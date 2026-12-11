import type { ReactNode } from "react";
import type { LucideIcon } from "@/components/icons";

export const Section = ({
  icon: Icon,
  title,
  aside,
  children,
}: {
  icon: LucideIcon;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) => (
  <section className="border-t border-slate-100 px-4 py-4 sm:px-6">
    <div className="mb-3 flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {aside && <div className="ms-auto text-xs font-semibold text-slate-500">{aside}</div>}
    </div>
    {children}
  </section>
);

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-500";
