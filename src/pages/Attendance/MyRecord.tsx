// The employee's own attendance record: his violations, what the rules did about each one, and where he stands now.
// Only for reading. HR handles excusing inside the pay period.
import { useTranslation } from "react-i18next";
import { Empty } from "@/components/home/HomeCard";
import { AlertTriangle, CheckCircle2, Clock } from "@/components/icons";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useGetMyRecordQuery, type RecordAction, type RecordItem, type ViolationType } from "@/rtk/Attendance/myRecordApi";

const ACTION_CLASS: Record<RecordAction["actionType"], string> = {
  warning: "bg-amber-100 text-amber-700",
  deduction: "bg-red-100 text-red-600",
  escalation: "bg-slate-200 text-slate-700",
};

const ActionTag = ({ action }: { action: RecordAction }) => {
  const { t } = useTranslation();
  const text =
    action.actionType === "deduction"
      ? action.unit === "fixed"
        ? t("record.deductFixed", { value: action.value })
        : t("record.deduct", { value: action.value, unit: t(`record.units.${action.unit}`, { count: Number(action.value) }) })
      : t(`record.actions.${action.actionType}`);
  return <span className={cn("rounded-full px-3 py-1 text-caption font-semibold", ACTION_CLASS[action.actionType])}>{text}</span>;
};

// each kind of violation has its own colour, so the list can be read at a glance
const TYPE_TONE: Record<ViolationType, { chip: string; bar: string; icon: React.ComponentType<{ className?: string }> }> = {
  late: { chip: "bg-amber-100 text-amber-700", bar: "bg-amber-400", icon: Clock },
  severe_late: { chip: "bg-orange-100 text-orange-700", bar: "bg-orange-500", icon: Clock },
  absence: { chip: "bg-red-100 text-red-600", bar: "bg-red-500", icon: AlertTriangle },
  early_leave: { chip: "bg-sky-100 text-sky-700", bar: "bg-sky-500", icon: Clock },
  no_punch: { chip: "bg-slate-200 text-slate-700", bar: "bg-slate-400", icon: AlertTriangle },
};

const asDate = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value));

const Row = ({ item, locale }: { item: RecordItem; locale: string }) => {
  const { t } = useTranslation();
  const showMinutes = item.minutesLate > 0 && item.violationType !== "absence";
  const tone = TYPE_TONE[item.violationType];
  const date = asDate(item.violationDate);
  return (
    <div className="relative flex gap-3 overflow-hidden rounded-2xl bg-white py-3 pe-4 ps-4">
      <span aria-hidden className={cn("absolute inset-y-0 start-0 w-1", tone.bar)} />
      <span className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-secondary">
        <span className="text-[20px] font-medium leading-none text-foreground">
          <bdi>{date.getDate()}</bdi>
        </span>
        <span className="mt-1 text-caption text-muted-foreground">{date.toLocaleDateString(locale, { month: "short" })}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-label font-semibold text-foreground">
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full", tone.chip)}>
                <tone.icon className="h-3 w-3" />
              </span>
              {t(`record.types.${item.violationType}`)}
            </span>
            <span className="mt-0.5 block text-caption text-muted-foreground">
              <bdi>{formatDate(item.violationDate)}</bdi>
              {showMinutes ? ` · ${t("record.minutes", { count: item.minutesLate })}` : ""}
              {item.occurrence ? ` · ${t("record.occurrence", { n: item.occurrence })}` : ""}
            </span>
          </span>
          {item.excused && <span className="rounded-full bg-green-100 px-3 py-1 text-caption font-semibold text-status-approved">{t("record.excused")}</span>}
        </div>
        {item.actions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.actions.map((a, i) => (
              <ActionTag key={i} action={a} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// "2026-12" for grouping, and the month name for the heading
const monthKey = (iso: string) => iso.slice(0, 7);

export default function MyRecord({ embedded = false }: { embedded?: boolean }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("ar") ? "ar-u-nu-latn" : "en-US";
  const { data, isLoading, isError } = useGetMyRecordQuery(undefined, { refetchOnMountOrArgChange: true });
  const items = data?.data ?? [];
  const standing = (data?.standing ?? []).filter((s) => s.count > 0);

  const months = items.reduce<Record<string, RecordItem[]>>((all, item) => {
    (all[monthKey(item.violationDate)] ||= []).push(item);
    return all;
  }, {});

  // how many of each kind in the list (the last 90 days)
  const perType = (Object.keys(TYPE_TONE) as ViolationType[])
    .map((type) => ({ type, count: items.filter((i) => i.violationType === type).length }))
    .filter((x) => x.count > 0);

  return (
    <div className="space-y-4 py-1">
      {!embedded && <h1 className="page-title max-md:hidden">{t("record.title")}</h1>}

      {isLoading && <Empty text={t("record.loading")} />}
      {isError && <Empty text={t("record.loadFailed")} />}

      {data && (
        <section className="surface p-5 sm:p-6">
          {items.length === 0 ? (
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-green-100 text-status-approved">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[24px] font-light leading-tight text-foreground">{t("profile.tabHint.recordClean")}</p>
                <p className="mt-1 text-caption text-muted-foreground">{t("record.none")}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-caption text-muted-foreground">{t("record.last90")}</p>
                <p className="mt-1 text-[40px] font-light leading-none text-foreground">
                  <bdi>{items.length}</bdi>
                </p>
                <p className="mt-2 max-w-md text-caption text-muted-foreground">{t("record.hint")}</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:max-w-[460px] lg:justify-end">
                {perType.map(({ type, count }) => {
                  const tone = TYPE_TONE[type];
                  return (
                    <span key={type} className="flex items-center gap-2 rounded-2xl bg-white/80 py-2 pe-4 ps-2">
                      <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl", tone.chip)}>
                        <tone.icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-[17px] font-medium leading-tight text-foreground">
                          <bdi>{count}</bdi>
                        </span>
                        <span className="block text-caption text-muted-foreground">{t(`record.types.${type}`)}</span>
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {standing.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <h2 className="text-section font-semibold text-foreground">{t("record.standing")}</h2>
          <div className="mt-3 grid gap-2 xl:grid-cols-2">
            {standing.map((s) => {
              const tone = TYPE_TONE[s.violationType];
              const percent = s.next ? Math.min(100, Math.round((s.count / s.next.at) * 100)) : 100;
              return (
                <div key={s.violationType} className="rounded-2xl bg-white px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 text-label font-semibold text-foreground">
                      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl", tone.chip)}>
                        <tone.icon className="h-4 w-4" />
                      </span>
                      <span className="truncate">{t(`record.types.${s.violationType}`)}</span>
                    </span>
                    <span className="shrink-0 text-caption text-muted-foreground">{t("record.count", { count: s.count })}</span>
                  </div>
                  {s.next && (
                    <>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                        <div className={cn("h-full rounded-full transition-all duration-500", tone.bar)} style={{ width: `${percent}%` }} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground">
                        <span>{t("record.nextAt", { n: s.next.at })}</span>
                        {s.next.actions.map((a, i) => (
                          <ActionTag key={i} action={a} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {Object.entries(months).map(([key, rows]) => (
        <section key={key} className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-section font-semibold text-foreground">
              <bdi>{new Date(`${key}-15T12:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" })}</bdi>
            </h2>
            <span className="rounded-full bg-secondary px-3 py-1 text-caption font-semibold text-foreground">
              <bdi>{rows.length}</bdi>
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            {rows.map((item) => (
              <Row key={item.id} item={item} locale={locale} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
