// The employee's own pay: what the company still owes him, his months, and each month's payslip.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/modal";
import { Empty } from "@/components/home/HomeCard";
import { Calendar, ChevronRight, Minus, Plus, Wallet } from "@/components/icons";
import { formatDate } from "@/lib/format";
import i18n from "@/i18n";
import { cn } from "@/lib/utils";
import { amountText } from "@/lib/payFormat";
import { useGetMyPayQuery, useGetMyPayslipQuery, type PayLine, type PayRow } from "@/rtk/Pay/myPayApi";

const STATE_CLASS: Record<PayRow["state"], string> = {
  paid: "bg-green-100 text-status-approved",
  partly_paid: "bg-amber-100 text-amber-700",
  unpaid: "bg-slate-100 text-slate-600",
};

const BAR_CLASS: Record<PayRow["state"], string> = {
  paid: "bg-status-approved",
  partly_paid: "bg-amber-500",
  unpaid: "bg-slate-300",
};

const percentOf = (paid: number, payable: number) => (payable > 0 ? Math.min(100, Math.max(0, Math.round((paid / payable) * 100))) : 0);

// A monthly period is named by its month; any other length by its dates
const periodTitle = (startDate: string, endDate: string) => {
  const days = (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86_400_000;
  if (days < 27) return `${formatDate(startDate)} — ${formatDate(endDate)}`;
  const locale = i18n.language?.startsWith("ar") ? "ar-u-nu-latn" : "en-US";
  return new Date(startDate).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
};

const ProgressBar = ({ state, percent }: { state: PayRow["state"]; percent: number }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
    <div className={cn("h-full rounded-full transition-all duration-500", BAR_CLASS[state])} style={{ width: `${percent}%` }} />
  </div>
);

const StateTag = ({ state }: { state: PayRow["state"] }) => {
  const { t } = useTranslation();
  return <span className={cn("shrink-0 rounded-full px-3 py-1 text-caption font-semibold", STATE_CLASS[state])}>{t(`pay.state.${state}`)}</span>;
};

// a line the system made has a plain name from its type; HR's own lines keep their name

const Lines = ({ lines, currency, negative }: { lines: PayLine[]; currency: string; negative?: boolean }) => {
  const { t } = useTranslation();
  if (!lines.length) return null;
  const lineName = (line: PayLine) => (line.kind === "violation" ? t("pay.violationLine") : line.label) || t(`pay.lineTypes.${line.type}`, { defaultValue: line.type.replace(/_/g, " ") });
  return (
    <div>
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
const Section = ({ title, total, currency, negative, icon: Icon, children }: { title: string; total: number; currency: string; negative?: boolean; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) => (
  <div className="mt-4">
    <div className="flex items-center justify-between gap-3 px-1 pb-1.5">
      <p className="flex items-center gap-1.5 text-caption font-semibold text-muted-foreground">
        <span className={cn("flex h-5 w-5 items-center justify-center rounded-full", negative ? "bg-red-100 text-destructive" : "bg-green-100 text-status-approved")}>
          <Icon className="h-3 w-3" />
        </span>
        {title}
      </p>
      <bdi className={cn("text-label font-semibold", negative ? "text-destructive" : "text-status-approved")}>
        {negative ? "−" : "+"}
        {amountText(total, currency)}
      </bdi>
    </div>
    {children}
  </div>
);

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
          {/* the result first: what you get, and how much of it is paid */}
          <div className="rounded-[22px] bg-secondary px-5 py-4">
            <p className="text-caption text-muted-foreground">{t("pay.net")}</p>
            <p className="text-[34px] font-light leading-tight text-foreground">
              <bdi>{amountText(slip.netSalary, currency)}</bdi>
            </p>
            <div className="mt-3">
              <ProgressBar state={slip.state} percent={percentOf(slip.paid, slip.payable)} />
              <div className="mt-1.5 flex items-center justify-between text-caption text-muted-foreground">
                <span>
                  {t("pay.paidSoFar")}: <bdi>{amountText(slip.paid, currency)}</bdi>
                </span>
                <span className="font-semibold text-foreground">
                  {t("pay.owedToYou")}: <bdi>{amountText(slip.owed, currency)}</bdi>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
            <span className="flex items-center gap-2 text-label font-medium text-foreground">
              <Wallet className="h-4 w-4 text-primary" />
              {t("pay.baseSalary")}
            </span>
            <bdi className="text-label font-semibold">{amountText(slip.baseSalary, currency)}</bdi>
          </div>

          {slip.earnings.length > 0 && (
            <Section title={t("pay.earnings")} total={slip.totalEarnings} currency={currency} icon={Plus}>
              <Lines lines={slip.earnings} currency={currency} />
            </Section>
          )}
          {slip.deductions.length > 0 && (
            <Section title={t("pay.deductions")} total={slip.totalDeductions} currency={currency} negative icon={Minus}>
              <Lines lines={slip.deductions} currency={currency} negative />
            </Section>
          )}
        </div>
      )}
    </Modal>
  );
};

const Stat = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0 rounded-2xl bg-white/80 px-4 py-3">
    <p className="truncate text-caption text-muted-foreground">{label}</p>
    <p className="truncate text-[17px] font-medium text-foreground">{children}</p>
  </div>
);

export default function MyPay({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useGetMyPayQuery(undefined, { refetchOnMountOrArgChange: true });
  const [open, setOpen] = useState<string | null>(null);
  const pay = data?.data;
  const rows = pay?.rows ?? [];
  const totalNet = rows.reduce((n, row) => n + (row.netSalary || 0), 0);
  const totalPaid = rows.reduce((n, row) => n + (row.paid || 0), 0);

  return (
    <div className="space-y-4 py-1">
      {!embedded && <h1 className="page-title max-md:hidden">{t("pay.title")}</h1>}

      {/* what is waiting for you, and the totals behind it */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-2 text-caption text-muted-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Wallet className="h-4 w-4" />
              </span>
              {t("pay.owedToYou")}
            </p>
            <p className="mt-2 text-[44px] font-light leading-none text-foreground">
              <bdi>{amountText(pay?.totalOwed ?? 0, pay?.currency)}</bdi>
            </p>
            <p className="mt-2 text-caption text-muted-foreground">{pay && pay.totalOwed <= 0 ? t("pay.nothingOwed") : t("pay.owedHint")}</p>
          </div>
          {pay && rows.length > 0 && (
            <div className="grid grid-cols-3 gap-2 lg:w-[460px]">
              <Stat label={t("pay.totalNet")}>
                <bdi>{amountText(totalNet, pay.currency)}</bdi>
              </Stat>
              <Stat label={t("pay.paidSoFar")}>
                <bdi>{amountText(totalPaid, pay.currency)}</bdi>
              </Stat>
              <Stat label={t("pay.months")}>
                <bdi>{rows.length}</bdi>
              </Stat>
            </div>
          )}
        </div>
      </section>

      <section className="surface p-4 sm:p-5">
        <h2 className="mb-3 text-section font-semibold text-foreground">{t("pay.months")}</h2>
        {isLoading && <Empty text={t("pay.loading")} />}
        {isError && <Empty text={t("pay.failed")} />}
        {pay && !rows.length && <Empty text={t("pay.none")} />}
        <ul className="grid gap-2 xl:grid-cols-2">
          {rows.map((row) => {
            const percent = percentOf(row.paid, row.payable);
            return (
              <li key={row.periodId}>
                <button type="button" onClick={() => setOpen(row.periodId)} className="group block w-full rounded-[22px] bg-white p-4 text-start transition duration-300 hover:-translate-y-0.5 hover:shadow-pill">
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Calendar className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-label font-semibold text-foreground">
                          <bdi>{periodTitle(row.startDate, row.endDate)}</bdi>
                        </span>
                        <span className="block truncate text-caption text-muted-foreground">
                          <bdi>
                            {formatDate(row.startDate)} — {formatDate(row.endDate)}
                          </bdi>
                        </span>
                      </span>
                    </span>
                    <StateTag state={row.state} />
                  </span>

                  <span className="mt-4 flex items-end justify-between gap-3">
                    <span>
                      <span className="block text-caption text-muted-foreground">{t("pay.net")}</span>
                      <span className="block text-[22px] font-light leading-tight text-foreground">
                        <bdi>{amountText(row.netSalary, pay?.currency)}</bdi>
                      </span>
                    </span>
                    {row.owed > 0 && (
                      <span className="text-end">
                        <span className="block text-caption text-muted-foreground">{t("pay.owedToYou")}</span>
                        <span className="block text-label font-semibold text-foreground">
                          <bdi>{amountText(row.owed, pay?.currency)}</bdi>
                        </span>
                      </span>
                    )}
                  </span>

                  <span className="mt-3 block">
                    <ProgressBar state={row.state} percent={percent} />
                  </span>
                  <span className="mt-2 flex items-center justify-between text-caption">
                    <span className="text-muted-foreground">{t("pay.progress", { percent: `\u2066${percent}%\u2069` })}</span>
                    <span className="flex items-center gap-0.5 font-semibold text-primary">
                      {t("pay.viewDetails")}
                      <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {open && <Payslip periodId={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
