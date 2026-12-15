import i18n from "@/i18n";

type DateInput = string | number | Date | null | undefined;

// Dates follow the app language. Digits stay Latin in Arabic.
const locale = () => (i18n.language?.startsWith("ar") ? "ar-u-nu-latn" : "en-US");

const parse = (value: DateInput) => {
  if (!value) return null;
  // A date without a time means that day locally, not midnight UTC
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00`)
      : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatWith =
  (options: Intl.DateTimeFormatOptions) =>
  (value: DateInput, fallback = "—") => {
    const date = parse(value);
    return date ? date.toLocaleString(locale(), options) : fallback;
  };

// Dec 10, 2026
export const formatDate = formatWith({
  month: "short",
  day: "numeric",
  year: "numeric",
});

// Dec 10
export const formatShortDate = formatWith({ month: "short", day: "numeric" });

// Dec 10, 2026, 3:30 PM
export const formatDateTime = formatWith({
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

// Today, Yesterday, 3 days ago, then the date
export const formatRelativeTime = (value: DateInput) => {
  const date = parse(value);
  if (!date) return "—";

  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return formatDate(date);
};
