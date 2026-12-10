// The status and priority pills used by every task screen.
const STATUS = {
  todo: { label: "To Do", pill: "bg-slate-100 text-slate-700", dot: "bg-slate-400" },
  in_progress: { label: "In Progress", pill: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  review: { label: "In Review", pill: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
  done: { label: "Done", pill: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  completed: { label: "Completed", pill: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  blocked: { label: "Blocked", pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
  pending: { label: "Pending", pill: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  on_hold: { label: "On Hold", pill: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
  cancelled: { label: "Cancelled", pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const PRIORITY = {
  low: { label: "Low", pill: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  medium: { label: "Medium", pill: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  high: { label: "High", pill: "bg-orange-100 text-orange-700", dot: "bg-orange-500" },
  urgent: { label: "Urgent", pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const Pill = ({ label, pill, dot }: { label: string; pill: string; dot: string }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${pill}`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    {label}
  </span>
);

export const StatusBadge = ({ status }: { status?: string | null }) => (
  <Pill {...(STATUS[status as keyof typeof STATUS] || STATUS.todo)} />
);

export const PriorityBadge = ({ priority }: { priority?: string | null }) => (
  <Pill {...(PRIORITY[priority as keyof typeof PRIORITY] || PRIORITY.medium)} />
);
