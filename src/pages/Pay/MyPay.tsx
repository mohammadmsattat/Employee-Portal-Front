// The employee's own pay: what the company still owes him, his months, and each month's payslip.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/modal";
import { Empty } from "@/components/home/HomeCard";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { amountText } from "@/lib/payFormat";
import { useGetMyPayQuery, useGetMyPayslipQuery, type PayLine, type PayRow } from "@/rtk/Pay/myPayApi";

const STATE_CLASS: Record<PayRow["state"], string> = {
  paid: "bg-green-100 text-status-approved",
  partly_paid: "bg-amber-100 text-amber-700",
  unpaid: "bg-slate-100 text-slate-600",
};

const StateTag = ({ state }: { state: PayRow["state"] }) => {
  const { t } = useTranslation();
  return <span className={cn("shrink-0 rounded-full px-3 py-1 text-caption font-semibold", STATE_CLASS[state])}>{t(`pay.state.${state}`)}</span>;
};

// a line the system made has a plain name from its type; HR's own lines keep their name

const Lines = ({ title, lines, currency, negative }: { title: string; lines: PayLine[]; currency: string; negative?: boolean }) => {
  const { t } = useTranslation();
  if (!lines.length) return null;
  const lineName = (line: PayLine) => (line.kind === "violation" ? t("pay.violationLine") : line.label) || t(`pay.lineTypes.${line.type}`, { defaultValue: line.type.replace(/_/g, " ") });
  return (
    <div className="mt-4">
      <p className="px-1 pb-1 text-caption text-muted-foreground">{title}</p>
      <ul className="space-y-1">
        {lines.map((line, index) => (
          <li key={index} className="flex items-start justify-between gap-3 rounded-2xl bg-white px-4 py-2.5">
            <span className="min-w-0">
              <span className="block text-label font-medium text-foreground">{lineName(line)}</span>
              {(line.lateUntil || line.description) && (
                <span className="block text-caption text-muted-foreground">
                  {line.lateUntil ? t("pay.lateLeave", { date: formatDate(line.lateUntil) }) : line.description}
                </span>
              )}
              {line.items?.map((item, i) => (
                <span key={i} className="mt-0.5 flex items-center justify-between gap-3 text-caption text-muted-foreground">
                  <span>
                    {t(`pay.violationTypes.${item.violation}`, { defaultValue: item.violation.replace(/_/g, " ") })}
                    {item.occurrence > 0 && ` · ${t("pay.occurrence", { n: item.occurrence })}`}
                    {item.date && (
                      <>
                        {" · "}
                        <bdi>{formatDate(item.date)}</bdi>
                      </>
                    )}
                  </span>
                  <bdi className="shrink-0">{amountText(item.amount, currency)}</bdi>
                </span>
              ))}
            </span>
            <bdi className={cn("shrink-0 text-label font-semibold", negative ? "text-destructive" : "text-foreground")}>
              {negative ? "−" : "+"}
              {amountText(line.amount, currency)}
            </bdi>
          </li>
        ))}
      </ul>
    </div>
  );
};
const Payslip = ({ periodId, onClose }: { periodId: string; onClose: () => void }) => {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useGetMyPayslipQuery(periodId);
  const slip = data?.data.payslip;
  const period = data?.data.period;
  const currency = slip?.employee.currency || "";

  return (
    <Modal open onClose={onClose} dismissible title={t("pay.payslip")} eyebrow={period ? `${formatDate(period.startDate)} — ${formatDate(period.endDate)}` : undefined} meta={slip && <StateTag state={slip.state} />}>
      {isLoading && <Empty text={t("pay.loading")} />}
      {isError && <Empty text={t("pay.failed")} />}
      {slip && (
        <div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
            <span className="text-label font-medium text-foreground">{t("pay.baseSalary")}</span>
            <bdi className="text-label font-semibold">{amountText(slip.baseSalary, currency)}</bdi>
          </div>
          <Lines title={t("pay.earnings")} lines={slip.earnings} currency={currency} />
          <Lines title={t("pay.deductions")} lines={slip.deductions} currency={currency} negative />

          <div className="mt-4 space-y-1 rounded-2xl bg-secondary px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-label font-semibold text-foreground">{t("pay.net")}</span>
              <bdi className="text-[20px] font-medium text-foreground">{amountText(slip.netSalary, currency)}</bdi>
            </div>
            <div className="flex items-center justify-between text-label text-muted-foreground">
              <span>{t("pay.paidSoFar")}</span>
              <bdi>{amountText(slip.paid, currency)}</bdi>
            </div>
            <div className="flex items-center justify-between text-label font-semibold text-foreground">
              <span>{t("pay.owedToYou")}</span>
              <bdi>{amountText(slip.owed, currency)}</bdi>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default function MyPay({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useGetMyPayQuery(undefined, { refetchOnMountOrArgChange: true });
  const [open, setOpen] = useState<string | null>(null);
  const pay = data?.data;

  return (
    <div className="space-y-4 py-1">
      {!embedded && <h1 className="page-title max-md:hidden">{t("pay.title")}</h1>}

      <section className="surface p-5">
        <p className="text-caption text-muted-foreground">{t("pay.owedToYou")}</p>
        <p className="text-[40px] font-light leading-tight text-foreground">
          <bdi>{amountText(pay?.totalOwed ?? 0, pay?.currency)}</bdi>
        </p>
        <p className="text-caption text-muted-foreground">{t("pay.owedHint")}</p>
      </section>

      <section className="surface p-4 sm:p-5">
        <h2 className="mb-3 text-section font-semibold text-foreground">{t("pay.months")}</h2>
        {isLoading && <Empty text={t("pay.loading")} />}
        {isError && <Empty text={t("pay.failed")} />}
        {pay && !pay.rows.length && <Empty text={t("pay.none")} />}
        <ul className="space-y-1.5">
          {pay?.rows.map((row) => (
            <li key={row.periodId}>
              <button type="button" onClick={() => setOpen(row.periodId)} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-start transition hover:bg-secondary">
                <span className="min-w-0">
                  <span className="block text-label font-medium text-foreground">
                    <bdi>
                      {formatDate(row.startDate)} — {formatDate(row.endDate)}
                    </bdi>
                  </span>
                  <span className="block text-caption text-muted-foreground">
                    {t("pay.net")}: <bdi>{amountText(row.netSalary, pay.currency)}</bdi>
                    {row.owed > 0 && (
                      <>
                        {" · "}
                        {t("pay.owedToYou")}: <bdi>{amountText(row.owed, pay.currency)}</bdi>
                      </>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <StateTag state={row.state} />
                  <span className="text-caption font-semibold text-primary">{t("pay.viewDetails")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {open && <Payslip periodId={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
