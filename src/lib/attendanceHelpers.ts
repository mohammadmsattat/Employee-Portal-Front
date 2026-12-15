import { AttendanceFingerprint } from "@/interfaces/attendance";
import { DailyFingerprintGroup } from "@/rtk/Fingerprint/fingerprintApi";

export interface AttendanceDayGroup {
  date: string;
  logs: AttendanceFingerprint[];
}

/* =========================================================
   Shifts (a night shift ends on the next day)
========================================================= */

// A check-in stays open this long
export const SHIFT_LIMIT_MINUTES = 16 * 60;

const DAY_MINUTES = 24 * 60;

// Minutes since midnight of the day the shift started
export const recordMinutes = (log: { Time: string; dayOffset?: number }) =>
  timeToMinutes(log.Time) + (log.dayOffset ?? 0) * DAY_MINUTES;

// When it happened, on the work location's clock (only for comparing)
export const recordClock = (log: {
  date: string;
  Time: string;
  dayOffset?: number;
}) => Date.parse(`${log.date}T00:00:00Z`) / 60000 + recordMinutes(log);

export const nowClock = (timezone?: string) => {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone || "Asia/Damascus",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());

  return recordClock({ date: getTodayDate(timezone || "Asia/Damascus"), Time: time });
};

// The day it really happened
export const actualDate = (log: { date: string; dayOffset?: number }) =>
  new Date(Date.parse(`${log.date}T00:00:00Z`) + (log.dayOffset ?? 0) * 86400000)
    .toISOString()
    .slice(0, 10);

// Moves a check-out made after midnight under the day of its check-in.
// For a night shift, pass its end time: a check-in before it joins yesterday's shift.
export const toShiftDays = (
  days: DailyFingerprintGroup[],
  nightShiftEnd?: string,
): DailyFingerprintGroup[] => {
  const logs = days
    .flatMap((day) => day.records || [])
    .sort((a, b) => recordClock(a) - recordClock(b));

  const byDate = new Map<string, AttendanceFingerprint[]>();
  let open: AttendanceFingerprint | null = null;

  for (const log of logs) {
    let shifted = log;

    if (log.type === "Check-in") {
      if (nightShiftEnd && timeToMinutes(log.Time) < timeToMinutes(nightShiftEnd)) {
        const previous = new Date(Date.parse(log.date) - 86400000)
          .toISOString()
          .slice(0, 10);
        shifted = { ...log, date: previous, dayOffset: 1 };
      }
      open = shifted;
    } else {
      if (
        open &&
        log.date > open.date &&
        recordClock(log) - recordClock(open) <= SHIFT_LIMIT_MINUTES
      ) {
        const offset =
          (Date.parse(log.date) - Date.parse(open.date)) / 86400000;
        shifted = { ...log, date: open.date, dayOffset: offset };
      }
      open = null;
    }

    byDate.set(shifted.date, [...(byDate.get(shifted.date) || []), shifted]);
  }

  return Array.from(byDate.entries())
    .map(([date, records]) => ({ date, records }))
    .sort((a, b) => b.date.localeCompare(a.date));
};

// A check-in with no check-out after the shift limit
export const isMissingCheckOut = (
  logs: AttendanceFingerprint[],
  timezone?: string,
) => {
  const last = logs[logs.length - 1];

  return (
    last?.type === "Check-in" &&
    nowClock(timezone) - recordClock(last) > SHIFT_LIMIT_MINUTES
  );
};

/* =========================================================
   Normalize Daily Fingerprints
========================================================= */

export const normalizeDailyFingerprints = (
  items: DailyFingerprintGroup[],
): AttendanceDayGroup[] => {
  const grouped = new Map<string, AttendanceFingerprint[]>();

  items.forEach((item: any) => {
    const nestedLogs =
      item.logs || item.records || item.fingerprints || item.attendance;

    const itemDate = item.date || item.day || "";

    /**
     * Group containing nested records.
     */
    if (Array.isArray(nestedLogs) && nestedLogs.length > 0) {
      const normalizedDate = itemDate || nestedLogs[0]?.date || "";

      if (!normalizedDate) {
        return;
      }

      const existing = grouped.get(normalizedDate) || [];

      grouped.set(normalizedDate, [...existing, ...nestedLogs]);

      return;
    }

    /**
     * Single fingerprint record.
     */
    if (item.Time && item.type && item.date) {
      const dateKey = item.date;

      const existing = grouped.get(dateKey) || [];

      grouped.set(dateKey, [...existing, item as AttendanceFingerprint]);
    }
  });

  return Array.from(grouped.entries())
    .map(([date, logs]) => ({
      date,

      logs: [...logs].sort((a, b) => recordMinutes(a) - recordMinutes(b)),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
};

/* =========================================================
   Duration
========================================================= */

export const getDuration = (logs: AttendanceFingerprint[]): string => {
  let total = 0;
  let openedAt: number | null = null;

  for (const log of logs) {
    if (log.type === "Check-in") {
      openedAt ??= recordMinutes(log);
    } else if (openedAt !== null) {
      total += Math.max(0, recordMinutes(log) - openedAt);
      openedAt = null;
    }
  }

  if (!total) return "—";

  const hours = Math.floor(total / 60);
  return hours > 0 ? `${hours}h ${total % 60}m` : `${total}m`;
};

/* =========================================================
   Time
========================================================= */

const timeToMinutes = (time?: string): number => {
  if (!time) {
    return 0;
  }

  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0;
  }

  return hours * 60 + minutes;
};

/* =========================================================
   Format Date
========================================================= */

export const formatDate = (date: string, locale: string): string => {
  if (!date) {
    return "";
  }

  /**
   * YYYY-MM-DD must be parsed as a
   * local calendar date, not UTC.
   */
  const [year, month, day] = date.split("-").map(Number);

  const localDate = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(localDate);
};

/* =========================================================
   Today
========================================================= */

export const getTodayDate = (timezone = "Asia/Damascus"): string => {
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
};

/* =========================================================
   Day Complete
========================================================= */

export const isDayComplete = (logs: AttendanceFingerprint[]): boolean => {
  const hasIn = logs.some((log) => log.type === "Check-in");

  const hasOut = logs.some((log) => log.type === "Check-out");

  return hasIn && hasOut;
};

/* =========================================================
   Has Check-in
========================================================= */

export const hasCheckIn = (logs: AttendanceFingerprint[]): boolean => {
  return logs.some((log) => log.type === "Check-in");
};

/* =========================================================
   Day Status
========================================================= */

export const getDayStatus = (
  logs: AttendanceFingerprint[],
): "complete" | "partial" | "absent" => {
  const hasIn = logs.some((log) => log.type === "Check-in");

  const hasOut = logs.some((log) => log.type === "Check-out");

  if (hasIn && hasOut) {
    return "complete";
  }

  if (hasIn) {
    return "partial";
  }

  return "absent";
};
