// Decorative picture of the HR portal (sample values, not real data).
import { useTranslation } from "react-i18next";
import { CalendarCheck, Check, Fingerprint, Wallet } from "@/components/icons";

const card = "absolute rounded-3xl bg-white p-4 text-foreground shadow-[0_24px_60px_rgba(4,30,76,0.28)]";

// Sunday 7 June 2026 starts the sample week
const WEEK = Array.from({ length: 7 }, (_, i) => new Date(2026, 5, 7 + i));

const Week = () => {
  const { i18n } = useTranslation();

  return (
    <div className="grid grid-cols-7 text-center text-white">
      {WEEK.map((date, i) => (
        <div key={i} className="space-y-1 lg:space-y-1.5">
          <p className="text-caption opacity-70">{date.toLocaleDateString(i18n.language, { weekday: "short" })}</p>
          <p className={i === 2 ? "mx-auto w-8 rounded-full bg-white py-1 text-body font-bold text-primary" : "py-1 text-body font-semibold"}>
            {date.getDate()}
          </p>
        </div>
      ))}
    </div>
  );
};

/** Cut-out tab in the top corner of a blue panel. */
const NotchTab = ({ label, size, labelSize }: { label: string; size: string; labelSize: string }) => (
  <>
    <div aria-hidden className={`absolute start-0 top-0 rtl:-scale-x-100 ${size}`}>
      <div className="h-full w-full rounded-br-[28px] bg-card" />
      <div className="absolute left-full top-0 h-7 w-7 bg-[radial-gradient(circle_at_100%_100%,transparent_27.5px,hsl(var(--card))_28px)]" />
      <div className="absolute left-0 top-full h-7 w-7 bg-[radial-gradient(circle_at_100%_100%,transparent_27.5px,hsl(var(--card))_28px)]" />
    </div>
    <p className={`absolute start-0 top-0 flex items-center justify-center gap-2 text-label font-bold text-primary ${labelSize}`}>
      <span className="h-2 w-2 rounded-full bg-primary" />
      {label}
    </p>
  </>
);

const LeaveRing = ({ className }: { className: string }) => {
  const { t } = useTranslation();

  return (
    <div className={`relative shrink-0 ${className}`}>
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
        <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.4" className="stroke-secondary" />
        <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="66 100" className="stroke-primary" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-section font-bold leading-none lg:text-title lg:leading-none">14</span>
        <span className="text-caption leading-tight text-muted-foreground">{t("auth.showcase.days")}</span>
      </div>
    </div>
  );
};

/** Smaller panel above the form on phones. `compact` keeps only the tab and headline. */
export function PhoneShowcase({ compact }: { compact?: boolean }) {
  const { t } = useTranslation();

  return (
    <aside className="relative mx-2 mt-3 overflow-hidden rounded-[28px] rounded-ss-none bg-gradient-to-br from-primary to-portal-hover px-4 pb-5 pt-16 lg:hidden">
      <NotchTab label={t("auth.showcase.badge")} size="h-12 w-44" labelSize="h-10 w-44" />

      <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border-[32px] border-white/[0.07]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -start-16 h-48 w-48 rounded-full bg-white/[0.07]" />

      <div aria-hidden className="absolute end-3 top-3 flex gap-2">
        {[CalendarCheck, Wallet].map((Icon, i) => (
          <span key={i} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-lg">
            <Icon className="h-5 w-5" />
          </span>
        ))}
      </div>

      {/* Left out on short screens so the form stays in view */}
      {!compact && (
        <div aria-hidden className="relative mb-4 [@media(max-height:700px)]:hidden">
          <div className="rounded-2xl border border-white/20 bg-white/10 px-2 pb-9 pt-2">
            <Week />
          </div>
          <div className="relative -mt-6 grid grid-cols-2 gap-3 px-2">
            <div className="flex items-center gap-2 rounded-2xl bg-white p-3 text-foreground shadow-lg">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <Fingerprint className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-caption leading-tight text-muted-foreground">{t("auth.showcase.checkedIn")}</p>
                <p className="text-section font-bold">08:57</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-white p-3 text-foreground shadow-lg">
              <LeaveRing className="h-12 w-12 [&>div>span:last-child]:hidden" />
              <p className="min-w-0 text-caption leading-tight text-muted-foreground">{t("auth.showcase.leaveBalance")}</p>
            </div>
          </div>
        </div>
      )}

      <h2 className="relative text-balance text-title font-bold tracking-tight text-white">{t("auth.showcase.title")}</h2>
    </aside>
  );
}

export default function HrShowcase() {
  const { t } = useTranslation();

  return (
    <aside className="relative hidden min-h-[640px] flex-col justify-between overflow-hidden rounded-[32px] rounded-ss-none bg-gradient-to-br from-primary to-portal-hover p-10 lg:flex">
      <NotchTab label={t("auth.showcase.badge")} size="h-14 w-56" labelSize="h-12 w-56" />

      <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full border-[56px] border-white/[0.07]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -start-20 h-80 w-80 rounded-full bg-white/[0.07]" />

      <div aria-hidden className="relative mx-auto my-auto h-[400px] w-full max-w-[440px]">
        {/* Week */}
        <div className="absolute inset-x-0 top-10 rounded-3xl border border-white/20 bg-white/10 px-4 pb-24 pt-4 backdrop-blur-md">
          <Week />
        </div>

        {/* Team */}
        <div className="absolute end-4 top-[150px] flex rtl:flex-row-reverse" dir="ltr">
          {["SA", "MK", "LN"].map((who, i) => (
            <span key={who} className={`-ml-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-caption font-bold ${["bg-secondary text-primary", "bg-amber-100 text-amber-700", "bg-green-100 text-status-approved"][i]}`}>
              {who}
            </span>
          ))}
          <span className="-ml-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-foreground text-caption font-bold text-white">
            +9
          </span>
        </div>

        {/* Attendance */}
        <div className={`${card} start-0 top-36 w-56`}>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Fingerprint className="h-6 w-6" />
            </span>
            <div>
              <p className="text-caption text-muted-foreground">{t("auth.showcase.checkedIn")}</p>
              <p className="text-title font-bold">08:57</p>
            </div>
          </div>
        </div>

        {/* Leave balance */}
        <div className={`${card} end-0 top-52 w-44 text-center`}>
          <p className="text-caption text-muted-foreground">{t("auth.showcase.leaveBalance")}</p>
          <LeaveRing className="mx-auto mt-2 h-24 w-24" />
        </div>

        {/* Approved request */}
        <div className={`${card} bottom-2 start-6 flex items-center gap-3 !py-3`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-status-approved">
            <Check className="h-5 w-5" />
          </span>
          <div>
            <p className="text-label font-semibold">{t("auth.showcase.approved")}</p>
            <p className="text-caption text-muted-foreground">{t("auth.showcase.annualLeave")}</p>
          </div>
        </div>

        {/* Shortcuts */}
        <div className="absolute end-4 top-0 flex gap-2">
          {[CalendarCheck, Wallet].map((Icon, i) => (
            <span key={i} className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-primary shadow-lg">
              <Icon className="h-6 w-6" />
            </span>
          ))}
        </div>
      </div>

      <div className="relative max-w-md text-white">
        <h2 className="text-balance text-display font-bold tracking-tight">{t("auth.showcase.title")}</h2>
        <p className="mt-3 text-body text-white/80">{t("auth.showcase.text")}</p>
      </div>
    </aside>
  );
}
