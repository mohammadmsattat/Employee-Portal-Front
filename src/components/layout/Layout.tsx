import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AppHeader from "./header/AppHeader";
import Bottombar from "./Bottombar";
import AddAdvanceRequestModal from "@/pages/Advance/AddAdvanceRequestModal";
import AddOvertimeRequestModal from "@/pages/Overtime/RequestOvertimeModal";
import AddLeaveRequestModal from "@/pages/Leaves/AddLeavesRequestModal";
import AttendanceActionModal from "@/components/attendance/AttendanceActionModal";
import { useAttendance } from "@/hooks/Attendance/useAttendance";
import { useTranslation } from "react-i18next";
import { ChangePasswordModal } from "@/components/auth/ChangePasswordModal";

// What pages can ask of the layout, via useOutletContext
export type LayoutContext = {
  openAttendanceModal: () => void;
  openModal: (type: "leave" | "advance" | "overtime") => void;
  attendance: ReturnType<typeof useAttendance>;
};

const Layout = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const [leaveOpen, setLeaveOpen] = useState(false);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [overtimeOpen, setOvertimeOpen] = useState(false);
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  // HR set or generated this employee's password: a warning suggests choosing his own (he may ignore it)
  const [passwordWarning, setPasswordWarning] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.mustChangePassword === true;
    } catch {
      return false;
    }
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const openModal = (type: "leave" | "advance" | "overtime") => {
    setLeaveOpen(false);
    setAdvanceOpen(false);
    setOvertimeOpen(false);

    if (type === "leave") setLeaveOpen(true);
    if (type === "advance") setAdvanceOpen(true);
    if (type === "overtime") setOvertimeOpen(true);
  };

  const attendance = useAttendance();
  const openAttendance = () => {
    attendance.refreshLocation();
    setAttendanceOpen(true);
  };
  const {
    workedTimeText,
    todayRecords,
    locationLoading,
    currentLocation,
    workLocation,
    isWithinDistance,
    canAction,
    handleFingerprint,
    mode,
    status,
    isRemoteAttendance,
  } = attendance;

  return (
    <div className="min-h-screen bg-[image:var(--page-gradient)] text-foreground">
      <AppHeader />
      {passwordWarning && (
        <div className="mx-3 mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-label text-amber-800 sm:mx-6 md:mx-8 xl:mx-10">
          <span className="min-w-0 flex-1">{t("changePassword.warning")}</span>
          <button type="button" onClick={() => setChangingPassword(true)} className="h-9 rounded-full bg-amber-600 px-4 text-label font-semibold text-white hover:bg-amber-700">
            {t("changePassword.title")}
          </button>
          <button type="button" onClick={() => setPasswordWarning(false)} className="h-9 rounded-full px-3 text-label font-semibold text-amber-800 hover:bg-amber-100">
            {t("changePassword.dismiss")}
          </button>
        </div>
      )}
      {changingPassword && (
        <ChangePasswordModal
          onClose={() => {
            setChangingPassword(false);
            try {
              if (JSON.parse(localStorage.getItem("user") || "null")?.mustChangePassword !== true) setPasswordWarning(false);
            } catch {
              // keep the warning
            }
          }}
        />
      )}

      <main className="relative min-h-screen w-full md:min-h-[calc(100dvh-92px)] px-3 pb-28 pt-3 sm:px-6 md:px-8 md:pb-10 md:pt-8 xl:px-10">
        <div key={pathname} className="mx-auto max-w-[1600px] animate-rise">
          <Outlet
            context={
              {
                openAttendanceModal: openAttendance,
                openModal,
                attendance,
              } satisfies LayoutContext
            }
          />
        </div>
      </main>

      <Bottombar
        openModal={openModal}
        onAttendanceAction={openAttendance}
        checkedIn={mode === "Check-out"}
        attendanceLabel={
          t(mode === "Check-in" ? "attendance.actions.checkInShort" : "attendance.actions.checkOutShort")
        }
      />

      <AttendanceActionModal
        isOpen={attendanceOpen}
        onClose={() => setAttendanceOpen(false)}
        workedTimeText={workedTimeText}
        todayRecords={todayRecords}
        locationLoading={locationLoading}
        currentLocation={currentLocation}
        workLocation={workLocation}
        isWithinDistance={isWithinDistance}
        canAction={canAction}
        isRemoteAttendance={isRemoteAttendance}
        handleFingerprint={handleFingerprint}
        mode={mode}
        status={status}
      />

      {leaveOpen && (
        <AddLeaveRequestModal
          isOpen={leaveOpen}
          onClose={() => setLeaveOpen(false)}
        />
      )}

      {advanceOpen && (
        <AddAdvanceRequestModal
          isOpen={advanceOpen}
          onClose={() => setAdvanceOpen(false)}
        />
      )}

      {overtimeOpen && (
        <AddOvertimeRequestModal
          isOpen={overtimeOpen}
          onClose={() => setOvertimeOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;
