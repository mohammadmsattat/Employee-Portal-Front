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

  const phoneColor: Record<string, string> = { pending: "text-amber-600", approved: "text-foreground", rejected: "text-destructive" };

  return (
    <>
      {/* phone: one strip, the number above its name */}
      <div className="grid w-full grid-cols-3 rounded-3xl bg-white/60 p-1 md:hidden">
        {PARTS.map(({ status }) => (
          <button
            key={status}
            type="button"
            aria-pressed={active === status}
            onClick={() => onPick(active === status ? "all" : status)}
            className={cn(
              "flex flex-col items-center rounded-[20px] py-1.5 transition",
              active === status ? "bg-white shadow-pill" : active !== "all" && "opacity-40",
            )}
          >
            <span className={cn("text-[20px] font-light leading-tight", phoneColor[status])}>{counts[status] || 0}</span>
            <span className="text-caption leading-tight text-muted-foreground">{t(`home.status.${status}`)}</span>
          </button>
        ))}
      </div>

      <div className="hidden w-full gap-1.5 md:flex">
        {PARTS.map(({ status, className }) => (
          <button
            key={status}
            type="button"
            aria-pressed={active === status}
            onClick={() => onPick(active === status ? "all" : status)}
            // wider when there are more, but never too narrow to read
            style={{ flexGrow: counts[status] || 0 }}
            className={cn("min-w-[7rem] basis-0 text-start transition", active !== "all" && active !== status && "opacity-40")}
          >
            <span className="block truncate px-3 pb-1.5 text-label text-muted-foreground">{t(`home.status.${status}`)}</span>
            <span className={cn("flex h-12 items-center rounded-full px-4 text-body font-semibold", className)}>{counts[status] || 0}</span>
          </button>
        ))}
      </div>
    </>
  );
};
