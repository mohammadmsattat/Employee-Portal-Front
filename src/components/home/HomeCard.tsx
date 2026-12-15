// The rounded card every home section sits in.
// `more` is the extra part: closed by default, opened with the round arrow. The choice is remembered.
import { useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, ChevronDown } from "@/components/icons";
import { toggleCard, useCardOpen } from "@/hooks/useCardOpen";
import { cn } from "@/lib/utils";

type HomeCardProps = {
  title: string;
  /** Page the round arrow button opens. */
  to?: string;
  /** Extra details, shown only when the card is opened. */
  more?: React.ReactNode;
  /** Name used to remember if the card is open. */
  id?: string;
  className?: string;
  /** Phones: the card becomes one row with this short value; it opens to show everything. */
  summary?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  /** Phones: a small mark on the row when something waits for the user. */
  attention?: boolean;
  children: React.ReactNode;
};

const phoneQuery = "(max-width: 767px)";
export const useIsPhone = () =>
  useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(phoneQuery);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(phoneQuery).matches,
    () => false,
  );

const roundButton = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white";

export default function HomeCard({ title, to, more, id, className, summary, icon: Icon, attention, children }: HomeCardProps) {
  const { t } = useTranslation();
  const open = useCardOpen(more ? id : undefined);
  const toggle = () => id && toggleCard(id);
  const phone = useIsPhone();
  const rowId = summary != null && id ? `m.${id}` : undefined;
  const rowOpen = useCardOpen(rowId);

  // phone: one short row, tap to see everything
  if (phone && rowId) {
    return (
      <section
        className={cn(
          "relative min-w-0 surface px-3 max-md:!bg-white",
          attention && "before:absolute before:inset-y-3 before:start-0 before:w-1 before:rounded-full before:bg-amber-400",
          className,
        )}
      >
        <div className="flex h-12 items-center gap-3">
          {Icon &&
            (to ? (
              <Link to={to} aria-label={title} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                <Icon className="h-4 w-4" />
              </Link>
            ) : (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                <Icon className="h-4 w-4" />
              </span>
            ))}
          <button type="button" onClick={() => toggleCard(rowId)} aria-expanded={rowOpen} className="min-w-0 truncate text-start text-caption font-medium uppercase tracking-wide text-foreground">
            {title}
          </button>
          <button type="button" onClick={() => toggleCard(rowId)} tabIndex={-1} aria-hidden className="flex h-full min-w-0 flex-1 items-center justify-end gap-2">
            <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-label font-semibold text-foreground">{summary}</span>
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-500", rowOpen && "rotate-180")} />
          </button>
        </div>
        <div className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease)]", rowOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
          <div className="min-h-0 overflow-hidden" aria-hidden={!rowOpen}>
            <div className="border-t border-slate-300/50 pb-3 pt-3">
              {children}
              {more && <div className="mt-3">{more}</div>}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={cn("lift flex min-w-0 flex-col surface p-4 sm:p-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-caption font-medium uppercase tracking-wide text-foreground md:text-section md:font-semibold md:normal-case md:tracking-normal">{title}</h2>
        <div className="flex items-center gap-2">
          {more && (
            <button type="button" onClick={toggle} aria-expanded={open} aria-label={t(open ? "home.showLess" : "home.showMore")} className={roundButton}>
              <ChevronDown className={cn("h-5 w-5 transition-transform duration-500", open && "rotate-180")} />
            </button>
          )}
          {to && (
            <Link to={to} aria-label={title} className={roundButton}>
              <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" />
            </Link>
          )}
        </div>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      {more && (
        // opens downward: rows 0fr -> 1fr grows the part smoothly without knowing its height
        <div className={cn("grid shrink-0 transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease)]", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
          <div className="min-h-0 overflow-hidden" aria-hidden={!open}>
            <div className="border-t border-slate-300/50 pt-4 mt-4">{more}</div>
          </div>
        </div>
      )}
    </section>
  );
}

export const Empty = ({ text }: { text: string }) => (
  <p className="flex flex-1 items-center justify-center py-8 text-center text-label text-muted-foreground">{text}</p>
);
