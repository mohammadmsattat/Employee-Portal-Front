// The employee's own attendance record: his violations, what the rules did about each one, and where he stands now.
// Only for reading. HR handles excusing inside the pay period.
import { useTranslation } from "react-i18next";
import { Empty } from "@/components/home/HomeCard";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useGetMyRecordQuery, type RecordAction, type RecordItem } from "@/rtk/Attendance/myRecordApi";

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

const Row = ({ item }: { item: RecordItem }) => {
  const { t } = useTranslation();
  const showMinutes = item.minutesLate > 0 && item.violationType !== "absence";
  return (
    <div className="rounded-2xl bg-white px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-label font-semibold text-foreground">{t(`record.types.${item.violationType}`)}</span>
          <span className="block text-caption text-muted-foreground">
            {formatDate(item.violationDate)}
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

  return (
    <div className="space-y-4 py-1">
      {!embedded && <h1 className="page-title max-md:hidden">{t("record.title")}</h1>}
      <p className="px-1 text-caption text-muted-foreground">{t("record.hint")}</p>

      {isLoading && <Empty text={t("record.loading")} />}
      {isError && <Empty text={t("record.loadFailed")} />}
      {data && !items.length && <Empty text={t("record.none")} />}

      {standing.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <h2 className="text-section font-semibold text-foreground">{t("record.standing")}</h2>
          <div className="mt-3 space-y-1.5">
            {standing.map((s) => (
              <div key={s.violationType} className="rounded-2xl bg-white px-4 py-3">
                <p className="text-label font-semibold text-foreground">
                  {t(`record.types.${s.violationType}`)} · {t("record.count", { count: s.count })}
                </p>
                {s.next ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground">
                    <span>{t("record.nextAt", { n: s.next.at })}</span>
                    {s.next.actions.map((a, i) => (
                      <ActionTag key={i} action={a} />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      )}

      {Object.entries(months).map(([key, rows]) => (
        <section key={key} className="surface p-4 sm:p-5">
          <h2 className="text-section font-semibold text-foreground">
            <bdi>{new Date(`${key}-15T12:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" })}</bdi>
          </h2>
          <div className="mt-3 space-y-1.5">
            {rows.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
