import { useTranslation } from "react-i18next";
// The status and priority pills used by every task screen.
const STATUS = {
  todo: { pill: "bg-slate-100 text-slate-700", dot: "bg-slate-400" },
  in_progress: { pill: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  review: { pill: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
  done: { pill: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  completed: { pill: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  blocked: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
  pending: { pill: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  on_hold: { pill: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
  cancelled: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const PRIORITY = {
  low: { pill: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  medium: { pill: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  high: { pill: "bg-orange-100 text-orange-700", dot: "bg-orange-500" },
  urgent: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const Pill = ({ label, pill, dot }: { label: string; pill: string; dot: string }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-caption font-semibold ${pill}`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    {label}
  </span>
);

export const StatusBadge = ({ status }: { status?: string | null }) => {
  const { t } = useTranslation();
  const key = status && status in STATUS ? (status as keyof typeof STATUS) : "todo";
  return <Pill {...STATUS[key]} label={t(`tasks.statuses.${key}`)} />;
};

export const PriorityBadge = ({ priority }: { priority?: string | null }) => {
  const { t } = useTranslation();
  const key = priority && priority in PRIORITY ? (priority as keyof typeof PRIORITY) : "medium";
  return <Pill {...PRIORITY[key]} label={t(`tasks.priorities.${key}`)} />;
};
