// The rounded card every home section sits in.
import { Link } from "react-router-dom";
import { ArrowUpRight } from "@/components/icons";
import { cn } from "@/lib/utils";

type HomeCardProps = {
  title: string;
  /** Page the round arrow button opens. */
  to?: string;
  className?: string;
  children: React.ReactNode;
};

export default function HomeCard({ title, to, className, children }: HomeCardProps) {
  return (
    <section className={cn("lift flex min-w-0 flex-col rounded-[28px] bg-white/50 ring-1 ring-white/70 backdrop-blur-xl p-5 sm:p-6", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-section font-semibold text-foreground">{title}</h2>
        {to && (
          <Link
            to={to}
            aria-label={title}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white"
          >
            <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export const Empty = ({ text }: { text: string }) => (
  <p className="flex flex-1 items-center justify-center py-8 text-center text-label text-muted-foreground">{text}</p>
);
