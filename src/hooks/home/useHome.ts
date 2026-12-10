// hooks/useHome.ts
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useGetAllLeavesQuery } from "@/rtk/leaves/LeavesApi";
import { useGetMyLeaveLogsQuery } from "@/rtk/leaves/LeaveLogsApi";
import { useGetMyLeaveRequestsQuery } from "@/rtk/leaves/leaveRequestsApi";
import { useGetMyAdvanceRequestsQuery } from "@/rtk/Advance/advanceRequestApi";
import { useGetMyOvertimeRequestsQuery } from "@/rtk/Overtime/overtimeRequestsApi";

import { IUser, LEAVE_REQUEST_STATUS } from "@/interfaces";
import { calculateLeaveBalances } from "@/lib/leaveBalance";
import baseURL from "@/Api/GlobalData";
import { hasSession, startSession } from "@/rtk/session";

const ERP_ORIGINS = [
  "https://sy.smartinb.ai",
  // local dashboard, in development only
  ...(import.meta.env.DEV
    ? ["http://localhost:3000", "http://localhost:5173"]
    : []),
];

export const useHome = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  // ===== User State =====
  const [user, setUser] = useState<IUser | null>(() => {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  });

  // ===== Mobile Tabs State =====
  const [activeTab, setActiveTab] = useState<
    "attendance" | "Balance" | "leaves"
  >("attendance");

  // ===== Group Info =====
  const group = useMemo(() => {
    const storedGroup = localStorage.getItem("group");
    return storedGroup ? JSON.parse(storedGroup) : null;
  }, []);

  // ===== Attendance Type =====
  const attendanceType = useMemo(() => {
    return group?.attendanceType || user?.groupId?.attendanceType || "fixed";
  }, [group, user]);

  const isRemoteAttendance = attendanceType === "remote";
  const leavePolicyId = useMemo(() => {
    const policyId =
      group?.leavePolicy?._id ||
      group?.leavePolicy ||
      group?.policiesSnapshot?.leavePolicy?._id ||
      group?.policiesSnapshot?.leavePolicy ||
      user?.groupId?.leavePolicy?._id ||
      user?.groupId?.leavePolicy ||
      user?.payrollGroupId?.policiesSnapshot?.leavePolicy?._id ||
      user?.payrollGroupId?.policiesSnapshot?.leavePolicy ||
      "";

    return policyId;
  }, [group, user]);

  // ===== Leave Data =====
  const {
    data: leaveTypesData,
    refetch: refetchLeaveTypes,
    isFetching: isFetchingLeaveTypes,
  } = useGetAllLeavesQuery(
    { page: 1, limit: 100, policyId: leavePolicyId },
    {
      skip: !leavePolicyId,
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
    },
  );

  const {
    data: leaveLogsData,
    refetch: refetchLeaveLogs,
    isFetching: isFetchingLeaveLogs,
  } = useGetMyLeaveLogsQuery(
    { page: 1, limit: 200 },
    {
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
    },
  );

  const { data: myLeaveRequests, refetch: refetchLeaveRequests } =
    useGetMyLeaveRequestsQuery(
      { page: 1, limit: 200, status: LEAVE_REQUEST_STATUS.PENDING },
      {
        refetchOnMountOrArgChange: true,
        refetchOnFocus: true,
      },
    );

  const { data: myAdvanceRequests, refetch: refetchAdvanceRequests } =
    useGetMyAdvanceRequestsQuery(
      { page: 1, limit: 200, status: LEAVE_REQUEST_STATUS.PENDING },
      {
        refetchOnMountOrArgChange: true,
        refetchOnFocus: true,
      },
    );

  const { data: myOvertimeRequests, refetch: refetchOvertimeRequests } =
    useGetMyOvertimeRequestsQuery(
      { page: 1, limit: 200, status: LEAVE_REQUEST_STATUS.PENDING },
      {
        refetchOnMountOrArgChange: true,
        refetchOnFocus: true,
      },
    );

  // ===== leavePolicyId =====
  useEffect(() => {
    if (leavePolicyId) {
      refetchLeaveTypes();
      refetchLeaveLogs();
      refetchLeaveRequests();
      refetchAdvanceRequests();
      refetchOvertimeRequests();
    }
  }, [leavePolicyId]);

  // ===== Leave Balances =====
  const leaveBalances = useMemo(() => {
    if (!leaveTypesData?.data || !leaveLogsData?.data) return [];
    return calculateLeaveBalances(leaveTypesData.data, leaveLogsData.data);
  }, [leaveTypesData, leaveLogsData]);

  // ===== Pending Requests =====
  const pendingRequests = useMemo(() => {
    const now = new Date();

    const leavePending = (myLeaveRequests?.data || [])
      .filter(
        (req) =>
          req.status === LEAVE_REQUEST_STATUS.PENDING &&
          new Date(req.endDate) >= now,
      )
      .map((req) => ({ ...req, requestType: "Leave" as const }));

    const advancePending = (myAdvanceRequests?.data || [])
      .filter((req) => req.status === LEAVE_REQUEST_STATUS.PENDING)
      .map((req) => ({ ...req, requestType: "Advance" as const }));

    const overtimePending = (myOvertimeRequests?.data || [])
      .filter((req) => req.status === LEAVE_REQUEST_STATUS.PENDING)
      .map((req) => ({ ...req, requestType: "Overtime" as const }));

    return [...leavePending, ...advancePending, ...overtimePending];
  }, [myLeaveRequests, myAdvanceRequests, myOvertimeRequests]);

  // ===== Geolocation Tracking =====
  useEffect(() => {
    // Remote employees do not need location tracking.
    if (isRemoteAttendance) {
      localStorage.removeItem("location");
      return;
    }

    // Check browser geolocation support.
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const location = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        };

        localStorage.setItem("location", JSON.stringify(location));
      },
      (err) => {
        console.error("Error getting location:", err);

        if (err.code === err.PERMISSION_DENIED) {
          // Remove previously saved location
          localStorage.removeItem("location");

          console.warn(
            "Location permission denied. Please enable location from browser settings.",
          );
        }

        if (err.code === err.POSITION_UNAVAILABLE) {
          console.warn("Location is currently unavailable.");
        }

        if (err.code === err.TIMEOUT) {
          console.warn("Location request timed out.");
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10000,
      },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isRemoteAttendance]);

  // ===== Listen for Login Messages =====
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (hasSession() && storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);

      if (leavePolicyId) {
        refetchLeaveTypes();
        refetchLeaveLogs();
        refetchLeaveRequests();
        refetchAdvanceRequests();
        refetchOvertimeRequests();
      }
    }

    const handler = async (event: MessageEvent) => {
      // Only the ERP dashboard may sign a user in this way
      if (!ERP_ORIGINS.includes(event.origin)) return;

      if (event.data?.type === "STAFF_LOGIN_TOKEN") {
        const { token, user: staff } = event.data;

        // Swap the token for the session cookie
        const res = await fetch(`${baseURL}/api/hrauth/session`, {
          method: "POST",
          credentials: "include",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;

        startSession(staff, token);
        setUser(staff);

        setTimeout(() => {
          refetchLeaveTypes();
          refetchLeaveLogs();
          refetchLeaveRequests();
          refetchAdvanceRequests();
          refetchOvertimeRequests();
        }, 100);
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [leavePolicyId]);

  // ===== Return Hook State & Actions =====
  return {
    user,
    setUser,
    leaveBalances,
    pendingRequests,
    activeTab,
    setActiveTab,
    navigate,
    t,
    i18n,

    // Attendance
    attendanceType,
    isRemoteAttendance,
  };
};
