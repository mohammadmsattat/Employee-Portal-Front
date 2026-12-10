import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppHeader from "./header/AppHeader";
import Bottombar from "./Bottombar";
import RequestsTabs from "./RequestsTabs";
import AddAdvanceRequestModal from "@/pages/Advance/AddAdvanceRequestModal";
import AddOvertimeRequestModal from "@/pages/Overtime/RequestOvertimeModal";
import AddLeaveRequestModal from "@/pages/Leaves/AddLeavesRequestModal";
import AttendanceActionModal from "@/components/attendance/AttendanceActionModal";
import { useAttendance } from "@/hooks/Attendance/useAttendance";
import { useTranslation } from "react-i18next";

// What pages can ask of the layout, via useOutletContext
export type LayoutContext = {
  openAttendanceModal: () => void;
  openModal: (type: "leave" | "advance" | "overtime") => void;
  attendance: ReturnType<typeof useAttendance>;
};

const Layout = () => {
  const { t } = useTranslation();

  const [leaveOpen, setLeaveOpen] = useState(false);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [overtimeOpen, setOvertimeOpen] = useState(false);
  const [attendanceOpen, setAttendanceOpen] = useState(false);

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
    lastCheckIn,
    lastCheckOut,
    workedTimeText,
    todayRecords,
    locationLoading,
    currentLocation,
    workLocation,
    isWithinDistance,
    canAction,
    handleFingerprint,
    mode,
    setMode,
    status,
    isRemoteAttendance,
  } = attendance;

  return (
    <div className="min-h-screen bg-[linear-gradient(165deg,#eef4fd_0%,#e8f0fd_55%,#d6e6fd_100%)] text-slate-950">
      <AppHeader />

      <main className="relative min-h-screen w-full px-4 pb-28 pt-5 sm:px-6 md:px-8 md:pb-10 md:pt-8 xl:px-10">
        <div className="mx-auto max-w-[1600px]">
          <RequestsTabs />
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
        attendanceLabel={
          mode === "Check-in" ? t("homePage.checkIn") : t("homePage.checkOut")
        }
      />

      <AttendanceActionModal
        isOpen={attendanceOpen}
        onClose={() => setAttendanceOpen(false)}
        lastCheckIn={lastCheckIn}
        lastCheckOut={lastCheckOut}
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
        setMode={setMode}
        status={status}
        t={t}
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
