// Small date helpers shared by the home cards.
import i18n from "@/i18n";

export const addDays = (date: Date, count: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);

/** Local calendar day as YYYY-MM-DD, comparable as text. */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const weekStart = (date: Date) => addDays(date, -date.getDay());

/** "25m" under an hour, otherwise "1h 5m". */
export const shortTime = (minutes: number) => (minutes < 60 ? i18n.t("attendance.units.minutes", { m: minutes }) : hoursText(minutes / 60));

export const hoursText = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return i18n.t("attendance.units.duration", { h: Math.floor(minutes / 60), m: minutes % 60 });
};
