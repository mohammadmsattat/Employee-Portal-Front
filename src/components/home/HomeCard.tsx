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
      <div className={cn("flex min-h-0 flex-1 flex-col", more && open && "xl:flex-row xl:gap-5")}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
        {more && (
          // closed: no room. Open: under the card on small screens, beside the main part on wide ones.
          <div
            aria-hidden={!open}
            className={cn(
              "min-h-0 overflow-hidden transition-all duration-500 ease-[var(--ease)]",
              open ? "mt-4 max-h-[600px] opacity-100 xl:mt-0 xl:max-h-none xl:flex-1" : "max-h-0 opacity-0 xl:max-w-0 xl:flex-none",
            )}
          >
            {more}
          </div>
        )}
      </div>
    </section>
  );
}

export const Empty = ({ text }: { text: string }) => (
  <p className="flex flex-1 items-center justify-center py-8 text-center text-label text-muted-foreground">{text}</p>
);
