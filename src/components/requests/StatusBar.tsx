// How the requests are split by status. Tap a part to filter by it.
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const PARTS = [
  { status: "pending", className: "bg-amber-300 text-slate-900" },
  { status: "approved", className: "bg-primary text-white" },
  {
    status: "rejected",
    className:
      "border border-destructive/40 text-destructive bg-[repeating-linear-gradient(135deg,rgb(var(--c-white-line)),rgb(var(--c-white-line))_6px,rgb(var(--c-red-100))_6px,rgb(var(--c-red-100))_9px)]",
  },
];

export const StatusBar = ({
  counts,
  active,
  onPick,
}: {
  counts: Record<string, number>;
  active: string;
  onPick: (status: string) => void;
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex w-full gap-1.5">
      {PARTS.map(({ status, className }) => (
        <button
          key={status}
          type="button"
          aria-pressed={active === status}
          onClick={() => onPick(active === status ? "all" : status)}
          // wider when there are more, but never too narrow to read
          style={{ flexGrow: counts[status] || 0 }}
          className={cn("min-w-[5.5rem] basis-0 text-start transition", active !== "all" && active !== status && "opacity-40")}
        >
          <span className="block truncate px-3 pb-1.5 text-label text-muted-foreground">{t(`home.status.${status}`)}</span>
          <span className={cn("flex h-12 items-center rounded-full px-4 text-body font-semibold", className)}>{counts[status] || 0}</span>
        </button>
      ))}
    </div>
  );
};
