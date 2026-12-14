// The rounded card every home section sits in.
// `more` is the extra part: closed by default, opened with the round arrow. The choice is remembered.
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
  children: React.ReactNode;
};

const roundButton = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white";

export default function HomeCard({ title, to, more, id, className, children }: HomeCardProps) {
  const { t } = useTranslation();
  const open = useCardOpen(more ? id : undefined);
  const toggle = () => id && toggleCard(id);

  return (
    <section className={cn("lift flex min-w-0 flex-col surface p-5 sm:p-6", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-section font-semibold text-foreground">{title}</h2>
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
