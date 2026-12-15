import { useState, useEffect, useMemo, useCallback } from "react";

import {
  DailyFingerprintGroup,
  useGetMyDailyFingerprintsQuery,
  useCreateLogedFingerprintMutation,
} from "@/rtk/Fingerprint/fingerprintApi";

import {
  AttendanceFingerprint,
  FingerprintType,
} from "@/interfaces/attendance";

import { hoursText } from "@/components/home/dates";
import { useGetMyGroupQuery } from "@/rtk/Auth/AuthApi";
import { useToast } from "@/hooks/use-toast";
import { addDays, format, parseISO } from "date-fns";
import { useGetMyLeaveRequestsQuery } from "@/rtk/leaves/leaveRequestsApi";
import {
  getTodayDate,
  toShiftDays,
  recordClock,
  nowClock,
  actualDate,
  SHIFT_LIMIT_MINUTES,
} from "@/lib/attendanceHelpers";
import { useTranslation } from "react-i18next";

import {
  attendanceCalculator,
  type AttendanceSummary,
  type GroupSettings,
  type Period,
  type FingerprintRecord,
  type DailyAttendance,
} from "@/lib/attendanceCalculator";

type LatLng = {
  latitude: number;
  longitude: number;
};

interface UseAttendanceOptions {
  startDate?: string;
  endDate?: string;
}

/* =========================================================
   Normalize Records
========================================================= */

const normalizeFingerprintRecords = (
  records: AttendanceFingerprint[],
): FingerprintRecord[] => {
  return records.map((record) => ({
    _id: record._id || "",
    userID: record.userID,
    companyId: record.companyId,
    date: record.date,
    Time: record.Time,
    dayOffset: record.dayOffset,
    type: record.type as "Check-in" | "Check-out",
    latitude: record.latitude,
    longitude: record.longitude,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    fullName: record.fullName,
    email: record.email,
  }));
};

/* =========================================================
   Get Local Group
========================================================= */

const getStoredGroup = (): any | null => {
  try {
    const storedGroup = localStorage.getItem("group");
    
    if (!storedGroup) {
      return null;
    }
    
    return JSON.parse(storedGroup);
  } catch {
    return null;
  }
};

/* =========================================================
   Hook
========================================================= */

export const useAttendance = (options: UseAttendanceOptions = {}) => {
  const { toast } = useToast();
  const { t, i18n } = useTranslation();

  /* =======================================================
     DATE RANGE
  ======================================================= */

  const startDate = options.startDate;
  const endDate = options.endDate;

  /* =======================================================
     PERIOD
  ======================================================= */

  const period: Period = useMemo(
    () => ({
      startDate,
      endDate,
    }),
    [startDate, endDate],
  );

  /* =======================================================
     ACTION STATE
  ======================================================= */

  const [actionLocked, setActionLocked] = useState(false);

  const [status, setStatus] = useState<"success" | "error" | null>(null);

  /* =======================================================
     GROUP SETTINGS
  ======================================================= */

  // Fresh from the server; the saved copy is used until it arrives.
  const { data: myGroup } = useGetMyGroupQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const storedGroup = useMemo(getStoredGroup, []);
  const hrGroup = myGroup ? myGroup.data : storedGroup;

  const groupSettings: GroupSettings | null = useMemo(() => {
    const group = hrGroup;

    if (!group) {
      return null;
    }

    return {
      _id: group?._id,

      groupName: group?.groupName,

      latinName: group?.latinName,

      companyId: group?.companyId,

      attendanceType: group?.attendanceType || "fixed",

      offDays: Array.isArray(group?.offDays) ? group.offDays : [],

      calendarRules: Array.isArray(group?.calendarRules)
        ? group.calendarRules
        : [],

      standardMonthlyHours: group?.standardMonthlyHours,

      severeLateAfter: group?.severeLateAfter,

      fixedAttendance: group?.fixedAttendance,

      flexibleAttendance: group?.flexibleAttendance,

      remoteAttendance: group?.remoteAttendance,

      locationId: group?.locationId
        ? {
            _id: group.locationId._id,

            name: group.locationId.name,

            timezone: group.locationId.timezone,

            latitude: Number(group.locationId.latitude),

            longitude: Number(group.locationId.longitude),

            radius: group.locationId.radius,
          }
        : null,
    };
  }, [hrGroup]);

  /* =======================================================
     ATTENDANCE TYPE
  ======================================================= */

  const isRemoteAttendance = groupSettings?.attendanceType === "remote";

  /* =======================================================
     WORK LOCATION
  ======================================================= */

  const workLocation: LatLng | null = useMemo(() => {
    const group = hrGroup;

    if (!group) {
      return null;
    }

    const location = group?.locationId;

    if (location?.latitude == null || location?.longitude == null) {
      return null;
    }

    return {
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
    };
  }, [hrGroup]);

  /* =======================================================
     CURRENT GEOLOCATION
  ======================================================= */

  const [currentLocation, setCurrentLocation] = useState<LatLng | null>(null);

  const [locationLoading, setLocationLoading] = useState(true);
  const [locationRequest, setLocationRequest] = useState(0);
  const refreshLocation = useCallback(() => setLocationRequest((n) => n + 1), []);

  useEffect(() => {
    // Remote employees do not need GPS.
    if (isRemoteAttendance) {
      setCurrentLocation(null);
      setLocationLoading(false);
      return;
    }

    setLocationLoading(true);

    if (!navigator.geolocation) {
      setLocationLoading(false);
      return;
    }

    let active = true;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!active) return;

        setCurrentLocation({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });

        setLocationLoading(false);
      },
      (error) => {
        if (!active) return;

        console.error("Error getting location:", error);

        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10000,
      },
    );

    return () => {
      active = false;
    };
  }, [isRemoteAttendance, locationRequest]);

  /* =======================================================
     FETCH ATTENDANCE
  ======================================================= */

  // One extra day on each side, so night shifts at the edges stay complete
  const queryArgs = useMemo(() => {
    const shift = (date: string | undefined, days: number) =>
      date && format(addDays(parseISO(date), days), "yyyy-MM-dd");

    return { startDate: shift(startDate, -1), endDate: shift(endDate, 1) };
  }, [startDate, endDate]);

  const { data, isLoading, isFetching } =
    useGetMyDailyFingerprintsQuery(queryArgs);

  const [createFingerprint, { isLoading: isSubmitting }] =
    useCreateLogedFingerprintMutation();

  /* =======================================================
     DAILY RECORDS
  ======================================================= */

  // The end of a fixed night shift (it ends on the next day)
  const fixed = groupSettings?.fixedAttendance;
  const nightShiftEnd =
    groupSettings?.attendanceType === "fixed" &&
    fixed?.startTime &&
    fixed?.endTime &&
    fixed.endTime < fixed.startTime
      ? fixed.endTime
      : undefined;

  const dailyRecords: DailyFingerprintGroup[] = useMemo(
    () =>
      toShiftDays(data?.data || [], nightShiftEnd).filter(
        (day) =>
          (!startDate || day.date >= startDate) &&
          (!endDate || day.date <= endDate),
      ),
    [data?.data, nightShiftEnd, startDate, endDate],
  );

  /* =======================================================
     FLAT RECORDS
  ======================================================= */

  const records: AttendanceFingerprint[] = useMemo(() => {
    return dailyRecords.flatMap((day) => day.records || []);
  }, [dailyRecords]);

  /* =======================================================
     NORMALIZED RECORDS
  ======================================================= */

  const fingerprintRecords: FingerprintRecord[] = useMemo(() => {
    return normalizeFingerprintRecords(records);
  }, [records]);

  /* =======================================================
     ATTENDANCE SUMMARY
  ======================================================= */

  const { data: approvedLeaves } = useGetMyLeaveRequestsQuery({
    page: 1,
    limit: 200,
    status: "approved",
  });

  const leaves = useMemo(
    () =>
      (approvedLeaves?.data || []).map((leave: any) => ({
        // saved as local midnight, so read it back in local time
        from: format(new Date(leave.startDate), "yyyy-MM-dd"),
        to: format(new Date(leave.endDate), "yyyy-MM-dd"),
        typeKey: leave.leaveType?.typeKey as string | undefined,
        reason: leave.reason as string | undefined,
      })),
    [approvedLeaves],
  );

  const summary: AttendanceSummary | null = useMemo(() => {
    if (!groupSettings) {
      return null;
    }

    // Without a range: from the first record (at least a week back) to today.
    const today = getTodayDate(groupSettings.locationId?.timezone);
    const weekAgo = new Date(`${today}T00:00:00Z`);
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
    const firstRecord = fingerprintRecords.reduce(
      (first, record) => (record.date && record.date < first ? record.date : first),
      weekAgo.toISOString().slice(0, 10),
    );

    return attendanceCalculator.calculate(
      { startDate: period.startDate ?? firstRecord, endDate: period.endDate ?? today },
      groupSettings,
      fingerprintRecords,
      leaves,
    );
  }, [period, groupSettings, fingerprintRecords, leaves]);

  /* =======================================================
     TODAY
  ======================================================= */

  const todayDate = useMemo(() => {
    const timezone = groupSettings?.locationId?.timezone || "Asia/Damascus";

    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
    } catch {
      const now = new Date();

      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(now.getDate()).padStart(2, "0")}`;
    }
  }, [groupSettings]);

  /* =======================================================
     LOCAL LAST ACTION
  ======================================================= */

  const [localLastAction, setLocalLastAction] = useState<{
    date: string;
    type: FingerprintType;
  } | null>(null);

  // The server's answer replaces the optimistic one
  useEffect(() => {
    setLocalLastAction(null);
  }, [data]);

  /* =======================================================
     LAST RECORD (a night shift may have started yesterday)
  ======================================================= */

  const lastServerRecord = useMemo(
    () =>
      records.reduce<AttendanceFingerprint | undefined>(
        (last, record) =>
          !last || recordClock(record) > recordClock(last) ? record : last,
        undefined,
      ),
    [records],
  );

  const recentRecord =
    lastServerRecord &&
    nowClock(groupSettings?.locationId?.timezone) -
      recordClock(lastServerRecord) <=
      SHIFT_LIMIT_MINUTES
      ? lastServerRecord
      : undefined;

  /* =======================================================
     TODAY RECORDS
  ======================================================= */

  // The running shift, or the one that ended this morning, else today
  const shiftDate = useMemo(() => {
    if (recentRecord?.type === "Check-in") return recentRecord.date;

    if (
      !dailyRecords.some((day) => day.date === todayDate) &&
      lastServerRecord &&
      actualDate(lastServerRecord) === todayDate
    ) {
      return lastServerRecord.date;
    }

    return todayDate;
  }, [recentRecord, lastServerRecord, dailyRecords, todayDate]);

  const todayRecords: AttendanceFingerprint[] = useMemo(() => {
    const today =
      dailyRecords.find((day) => day?.date === shiftDate)?.records || [];

    return [...today].sort((a, b) => recordClock(a) - recordClock(b));
  }, [dailyRecords, shiftDate]);

  /* =======================================================
     EFFECTIVE LAST TYPE
  ======================================================= */

  const localLastType =
    localLastAction?.date === todayDate ? localLastAction.type : null;

  const effectiveLastType = localLastType ?? recentRecord?.type ?? null;

  /* =======================================================
     NEXT ACTION
  ======================================================= */

  const nextAction: FingerprintType =
    effectiveLastType === "Check-in" ? "Check-out" : "Check-in";

  /* =======================================================
     LAST CHECK IN
  ======================================================= */

  const lastCheckIn = useMemo(() => {
    return [...todayRecords]
      .reverse()
      .find((record) => record.type === "Check-in");
  }, [todayRecords]);

  /* =======================================================
     LAST CHECK OUT
  ======================================================= */

  const lastCheckOut = useMemo(() => {
    return [...todayRecords]
      .reverse()
      .find((record) => record.type === "Check-out");
  }, [todayRecords]);

  /* =======================================================
     WORKED TIME
  ======================================================= */

  const workedTimeText = useMemo(() => {
    if (!groupSettings) {
      return "--";
    }

    const todayDetails = summary?.dailyDetails.find(
      (day) => day.date === shiftDate,
    );

    if (!todayDetails) {
      return "--";
    }

    const totalMinutes = Math.round(todayDetails.workedHours * 60);

    if (totalMinutes <= 0) {
      return "--";
    }

    return hoursText(totalMinutes / 60);
  }, [summary, shiftDate, groupSettings, i18n.language]);

  /* =======================================================
     DISTANCE
  ======================================================= */

  const distanceMeters = useMemo(() => {
    if (!workLocation || !currentLocation) {
      return null;
    }

    const R = 6371000;

    const lat1 = (workLocation.latitude * Math.PI) / 180;

    const lat2 = (currentLocation.latitude * Math.PI) / 180;

    const deltaLat =
      ((currentLocation.latitude - workLocation.latitude) * Math.PI) / 180;

    const deltaLon =
      ((currentLocation.longitude - workLocation.longitude) * Math.PI) / 180;

    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(R * c);
  }, [workLocation, currentLocation]);

  /* =======================================================
     WITHIN WORK DISTANCE
  ======================================================= */

  const allowedRadius = groupSettings?.locationId?.radius ?? 150;

  const isWithinDistance = useMemo(() => {
    if (distanceMeters == null) {
      return false;
    }

    return distanceMeters <= allowedRadius;
  }, [distanceMeters, allowedRadius]);

  /* =======================================================
     READINESS
  ======================================================= */

  const isReady = isRemoteAttendance
    ? !isLoading
    : !isLoading && !locationLoading && !!currentLocation && !!workLocation;

  /* =======================================================
     ACTION PERMISSIONS
  ======================================================= */

  const canAction =
    isReady &&
    !actionLocked &&
    !isSubmitting &&
    (isRemoteAttendance || isWithinDistance);

  const canCheckIn = canAction && nextAction === "Check-in";

  const canCheckOut = canAction && nextAction === "Check-out";

  /* =======================================================
     ACTION HANDLER
  ======================================================= */

  const handleAction = useCallback(
    async (type: FingerprintType) => {
      if (actionLocked || !isReady) {
        return;
      }

      // Location validation only for Fixed and Flexible employees.
      if (!isRemoteAttendance) {
        if (!workLocation || !currentLocation) {
          toast({
            title: t("attendance.messages.noWorkLocation"),
            variant: "destructive",
          });

          return;
        }

        const distance = distanceMeters ?? Infinity;

        if (distance > allowedRadius) {
          toast({
            title: t("attendance.messages.tooFar", { distance }),
            variant: "destructive",
          });

          return;
        }
      }

      try {
        setActionLocked(true);

        setLocalLastAction({
          date: todayDate,
          type,
        });

        // Remote: send the fingerprint without GPS coordinates.
        // Fixed / Flexible: send GPS coordinates as before.
        const fingerprintPayload = isRemoteAttendance
          ? { type }
          : {
              type,
              latitude: currentLocation!.latitude,
              longitude: currentLocation!.longitude,
            };

        await createFingerprint(
          fingerprintPayload as Parameters<typeof createFingerprint>[0],
        ).unwrap();

        toast({
          title: t(type === "Check-in" ? "attendance.messages.checkedIn" : "attendance.messages.checkedOut"),
        });
      } catch (error: any) {
        setLocalLastAction(null);

        toast({
          title: error?.data?.message || t("attendance.messages.failed"),
          variant: "destructive",
        });

        throw error;
      } finally {
        setActionLocked(false);
      }
    },
    [
      actionLocked,
      isReady,
      isRemoteAttendance,
      workLocation,
      currentLocation,
      distanceMeters,
      allowedRadius,
      todayDate,
      createFingerprint,
      toast,
      t,
    ],
  );

  /* =======================================================
     FINGERPRINT ACTION
  ======================================================= */

  const handleFingerprint = useCallback(async () => {
    if (!canAction) {
      return;
    }

    try {
      await handleAction(nextAction);

      setStatus("success");

      setTimeout(() => {
        setStatus(null);
      }, 2000);
    } catch {
      setStatus("error");

      setTimeout(() => {
        setStatus(null);
      }, 2000);
    }
  }, [canAction, handleAction, nextAction]);

  /* =======================================================
     GET DAY DETAILS
  ======================================================= */

  const getDayDetails = useCallback(
    (date: string): DailyAttendance | null => {
      if (!groupSettings) {
        return null;
      }

      const dayRecords = fingerprintRecords.filter(
        (record) => record.date === date,
      );

      return attendanceCalculator.getDayDetails(
        date,
        groupSettings,
        dayRecords,
      );
    },
    [groupSettings, fingerprintRecords],
  );

  /* =======================================================
     RETURN
  ======================================================= */

  return {
    records,
    dailyRecords,
    todayRecords,
    shiftDate,
    lastCheckIn,
    lastCheckOut,
    workedTimeText,
    canCheckIn,
    canCheckOut,
    canAction,
    handleAction,
    handleFingerprint,
    isLoading,
    isFetching,
    locationLoading,
    refreshLocation,
    isSubmitting,
    currentLocation,
    workLocation,
    distanceMeters,
    isWithinDistance,
    mode: nextAction,
    nextAction,
    setMode: () => {},
    status,
    t,
    i18n,
    summary,
    leaves,
    period,
    groupSettings,
    isRemoteAttendance,
    getDayDetails,
  };
};
