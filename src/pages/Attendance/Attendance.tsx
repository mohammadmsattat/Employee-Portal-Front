import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { LayoutContext } from "@/components/layout/Layout";

import LoadingFull from "@/components/ui/LoadingSkeleton";
import AttendanceCard from "@/components/home/AttendanceCard";
import { PhoneAttendanceTop } from "@/components/attendance/PhoneAttendanceTop";
import { useIsPhone } from "@/components/home/HomeCard";
import { AttendanceHeader } from "@/components/attendance/AttendanceHeader";
import { AttendanceNumbers } from "@/components/attendance/AttendanceNumbers";
import { AttendanceCalendar } from "@/components/attendance/AttendanceCalendar";
import { dayKey } from "@/components/home/dates";

import { useAttendance } from "@/hooks/Attendance/useAttendance";
import { getTodayDate, normalizeDailyFingerprints } from "@/lib/attendanceHelpers";
import { hasSession } from "@/rtk/session";

const Attendance = () => {
  const signedIn = hasSession();
  const phone = useIsPhone();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  // the chosen month
  const attendance = useAttendance({
    startDate: dayKey(month),
    endDate: dayKey(new Date(month.getFullYear(), month.getMonth() + 1, 0)),
  });

  // today (does not follow the chosen month)
  const { attendance: current, openAttendanceModal } = useOutletContext<LayoutContext>();

  if (!signedIn || attendance.isLoading) {
    return <LoadingFull titleLines={signedIn ? 2 : 1} cardLines={signedIn ? 4 : 2} className="min-h-[60vh]" />;
  }

  const timezone = attendance.groupSettings?.locationId?.timezone;
  const today = getTodayDate(timezone);

  const details = new Map((attendance.summary?.dailyDetails ?? []).map((day) => [day.date, day]));
  const logs = new Map(normalizeDailyFingerprints(attendance.dailyRecords).map((day) => [day.date, day.logs]));

  return (
    <div className="space-y-3 py-1 md:space-y-4">
      <AttendanceHeader month={month} onChange={setMonth} />
      {phone && (
        <div className={`transition-opacity ${attendance.isFetching ? "pointer-events-none opacity-40" : ""}`}>
          <PhoneAttendanceTop month={month} onChange={setMonth} summary={attendance.summary} today={today} current={current} />
        </div>
      )}

      <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-3">
        {!phone && <AttendanceCard attendance={current} openAttendanceModal={openAttendanceModal} detailed />}

        {/* faded while another month is loading, the old numbers are not for it */}
        <div className={`min-w-0 space-y-3 transition-opacity sm:space-y-4 lg:col-span-2 ${attendance.isFetching ? "pointer-events-none opacity-40" : ""}`}>
          {!phone && <AttendanceNumbers summary={attendance.summary} today={today} />}
          <AttendanceCalendar
            month={month}
            details={details}
            logs={logs}
            leaves={attendance.leaves}
            currentDate={current.shiftDate}
            group={attendance.groupSettings}
          />
        </div>
      </div>
    </div>
  );
};

export default Attendance;
