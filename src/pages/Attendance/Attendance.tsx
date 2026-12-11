import { useOutletContext } from "react-router-dom";
import type { LayoutContext } from "@/components/layout/Layout";

import LoadingFull from "@/components/ui/LoadingSkeleton";
import AttendanceCard from "@/components/home/AttendanceCard";
import { AttendanceHeader } from "@/components/attendance/AttendanceHeader";
import { AttendanceNumbers } from "@/components/attendance/AttendanceNumbers";
import { AttendanceHistory, type HistoryDay } from "@/components/attendance/AttendanceHistory";

import { useAttendance } from "@/hooks/Attendance/useAttendance";
import { useAttendanceFilters } from "@/hooks/Attendance/useAttendanceFilters";
import { getTodayDate, normalizeDailyFingerprints } from "@/lib/attendanceHelpers";
import { hasSession } from "@/rtk/session";

const Attendance = () => {
  const signedIn = hasSession();
  const filters = useAttendanceFilters();

  // the chosen period
  const attendance = useAttendance({
    startDate: filters.periodStartDate,
    endDate: filters.periodEndDate,
  });

  // today (does not follow the filter)
  const { attendance: current, openAttendanceModal } = useOutletContext<LayoutContext>();

  if (!signedIn || attendance.isLoading) {
    return <LoadingFull titleLines={signedIn ? 2 : 1} cardLines={signedIn ? 4 : 2} className="min-h-[60vh]" />;
  }

  const timezone = attendance.groupSettings?.locationId?.timezone;
  const today = getTodayDate(timezone);

  // Days with records, plus absent days. The shift in the today card is not repeated.
  const details = new Map((attendance.summary?.dailyDetails ?? []).map((day) => [day.date, day]));
  const logs = new Map(normalizeDailyFingerprints(attendance.dailyRecords).map((day) => [day.date, day.logs]));
  const absent = [...details.values()].filter((day) => day.isAbsent && day.date < today).map((day) => day.date);

  const days: HistoryDay[] = [...new Set([...logs.keys(), ...absent])]
    .filter((date) => date !== current.shiftDate)
    .sort((a, b) => b.localeCompare(a))
    .map((date) => ({ date, logs: logs.get(date) ?? [], details: details.get(date) }));

  return (
    <div className="space-y-5 py-1">
      <AttendanceHeader {...filters} today={today} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <AttendanceCard attendance={current} openAttendanceModal={openAttendanceModal} detailed />

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <AttendanceNumbers summary={attendance.summary} today={today} />
          <AttendanceHistory days={days} timezone={timezone} showMonth={filters.filterType !== "month"} />
        </div>
      </div>
    </div>
  );
};

export default Attendance;
