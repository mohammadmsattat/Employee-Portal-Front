// Everything about one request, and the approve / reject buttons when it waits for you.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Circle, Clock, Paperclip, X } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { hoursText } from "@/components/home/dates";
import type { RequestItem } from "@/hooks/requests/useRequests";
import { KIND_ICON, STATUS_CLASS, money, timeOfDay, typeName } from "./requestText";
import { primaryButton, secondaryButton } from "./formKit";
import { PersonAvatar } from "@/components/people/PersonAvatar";

type Props = {
  item: RequestItem;
  approving: boolean;
  answering: boolean;
  onClose: () => void;
  onAnswer: (action: "approve" | "reject", reason?: string) => void;
};

const STEP_ICON = { approved: Check, rejected: X } as Record<string, typeof Check>;

export const RequestDetails = ({ item, approving, answering, onClose, onAnswer }: Props) => {
  const { t } = useTranslation();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const Icon = KIND_ICON[item.kind];

  // the one number the request is about, then the details around it
  const headline =
    item.kind === "leave"
      ? { label: t("requests.details.days"), value: t("home.days", { count: item.days }) }
      : item.kind === "overtime"
        ? { label: t("requests.details.hours"), value: hoursText(item.hours || 0) }
        : { label: t("requests.details.amount"), value: money(item.amount) };

  const facts =
    item.kind === "leave"
      ? [
          { label: t("requests.form.from"), value: formatDate(item.from) },
          { label: t("requests.form.to"), value: formatDate(item.to) },
        ]
      : item.kind === "overtime"
        ? [
            { label: t("requests.details.date"), value: formatDate(item.from) },
            { label: t("requests.details.time"), value: <bdi dir="ltr">{`${timeOfDay(item.from)} – ${timeOfDay(item.to)}`}</bdi> },
          ]
        : [{ label: t("requests.details.installments"), value: item.installments || t("requests.details.atOnce") }];

  const footer =
    approving && item.canAct ? (
      rejecting ? (
        <>
          <button type="button" className={secondaryButton} onClick={() => setRejecting(false)} disabled={answering}>
            {t("buttons.cancel")}
          </button>
          <button
            type="button"
            className={cn(primaryButton, "bg-destructive hover:bg-destructive/90")}
            onClick={() => onAnswer("reject", reason.trim())}
            disabled={answering || !reason.trim()}
          >
            {t("requests.confirmReject")}
          </button>
        </>
      ) : (
        <>
          <button type="button" className={cn(secondaryButton, "bg-white text-destructive hover:bg-red-50 sm:flex-1")} onClick={() => setRejecting(true)} disabled={answering}>
            {t("requests.reject")}
          </button>
          <button type="button" className={cn(primaryButton, "sm:flex-1")} onClick={() => onAnswer("approve")} disabled={answering}>
            {t("requests.approve")}
          </button>
        </>
      )
    ) : undefined;

  const card = "rounded-[24px] bg-white p-4";

  return (
    <Modal
      open
      soft
      onClose={onClose}
      dismissible={!rejecting}
      title={typeName(t, item.kind, item.typeKey)}
      eyebrow={approving ? item.person : t(`navigation.${item.kind}`)}
      icon={approving ? <PersonAvatar name={item.person} image={item.personImage} className="h-12 w-12" /> : <Icon className="h-5 w-5" />}
      meta={
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-caption font-semibold", STATUS_CLASS[item.status])}>
            <span className="h-2 w-2 rounded-full bg-current" />
            {t(`home.status.${item.status}`, item.status)}
          </span>
          <span className="text-caption text-muted-foreground">{t("requests.details.sentOn", { date: formatDate(item.createdAt) })}</span>
        </div>
      }
      className="sm:max-w-lg"
      footer={footer}
    >
      <div className="space-y-3">
        <div className={card}>
          <p className="text-caption text-muted-foreground">{headline.label}</p>
          <p className="text-[40px] font-light leading-tight text-foreground">{headline.value}</p>

          {approving && item.canAct && item.inClosedPeriod && (
            <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-label text-amber-800">{t(item.kind === "overtime" ? "requests.closedPeriodWarningOvertime" : "requests.closedPeriodWarning")}</p>
          )}

          <dl className="mt-3 flex flex-wrap gap-2">
            {facts.map((fact, index) => (
              <div key={fact.label} className="min-w-[8rem] flex-1">
                <dt className="px-3 pb-1 text-caption text-muted-foreground">{fact.label}</dt>
                <dd
                  className={cn(
                    "flex min-h-11 items-center rounded-full px-4 text-label font-semibold",
                    index === 0 ? "bg-primary text-white" : "border border-slate-300 text-foreground",
                  )}
                >
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {(item.reason || item.attachment) && (
          <div className={card}>
            {item.reason && (
              <>
                <p className="text-caption text-muted-foreground">{t("requests.details.reason")}</p>
                <p className="break-words text-body text-foreground">{item.reason}</p>
              </>
            )}
            {item.attachment && (
              <a
                href={item.attachment}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-label font-semibold text-primary", item.reason && "mt-3")}
              >
                <Paperclip className="h-4 w-4" />
                {t("requests.details.attachment")}
              </a>
            )}
          </div>
        )}

        {item.rejectionReason && (
          <div className="rounded-[24px] bg-red-50 p-4">
            <p className="text-caption text-destructive">{t("requests.details.rejectionReason")}</p>
            <p className="break-words text-body text-destructive">{item.rejectionReason}</p>
          </div>
        )}

        {item.steps.length > 0 && (
          <div className={card}>
            <p className="mb-3 text-caption text-muted-foreground">{t("requests.details.approvals")}</p>
            <ol className="space-y-2">
              {item.steps.map((step) => {
                const StepIcon = STEP_ICON[step.status] ?? (step.current ? Clock : Circle);
                const colors = STATUS_CLASS[step.status === "pending" && !step.current ? "" : step.status] ?? "bg-slate-100 text-muted-foreground";

                return (
                  <li key={step.number} className={cn("flex items-center gap-3 rounded-full py-1.5 pe-3 ps-1.5", step.current && "bg-secondary")}>
                    <PersonAvatar name={step.name} image={step.image} className="h-10 w-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-semibold text-foreground">
                        {step.name || t("requests.details.step", { number: step.number })}
                      </span>
                      {step.byHr && <span className="block truncate text-caption text-muted-foreground">{t("requests.details.byHr")}</span>}
                    </span>
                    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-caption font-semibold", colors)}>
                      <StepIcon className="h-3.5 w-3.5" />
                      {step.current ? t("requests.details.waiting") : t(`home.status.${step.status}`, step.status)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {rejecting && (
          <Textarea
            autoFocus
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t("requests.rejectPlaceholder")}
            className="resize-none rounded-[24px] border-0 bg-white p-4"
          />
        )}
      </div>
    </Modal>
  );
};
