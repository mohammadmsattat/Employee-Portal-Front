// Every check-in and check-out of one shift.
import { useTranslation } from "react-i18next";
import { LogIn, LogOut } from "@/components/icons";
import type { AttendanceFingerprint } from "@/interfaces/attendance";

export const timeText = (log?: AttendanceFingerprint) =>
  log ? `${log.Time.slice(0, 5)}${log.dayOffset ? " +1" : ""}` : "—";

export const AttendanceTimes = ({ logs }: { logs: AttendanceFingerprint[] }) => {
  const { t } = useTranslation();

  if (!logs.length) return null;

  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {logs.map((log) => {
        const isCheckIn = log.type === "Check-in";
        const Icon = isCheckIn ? LogIn : LogOut;

        return (
          <li key={log._id} className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-label text-foreground">
            <Icon className={`h-4 w-4 rtl:-scale-x-100 ${isCheckIn ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-muted-foreground">{t(isCheckIn ? "attendance.actions.checkIn" : "attendance.actions.checkOut")}</span>
            <bdi dir="ltr">{timeText(log)}</bdi>
          </li>
        );
      })}
    </ul>
  );
};
