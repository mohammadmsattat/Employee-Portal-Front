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
import { KIND_ICON, STATUS_CLASS, dateRange, money, timeOfDay, typeName } from "./requestText";
import { primaryButton, secondaryButton } from "./formKit";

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

  const facts =
    item.kind === "leave"
      ? [
          { label: t("requests.details.dates"), value: dateRange(item) },
          { label: t("requests.details.days"), value: item.days },
        ]
      : item.kind === "overtime"
        ? [
            { label: t("requests.details.date"), value: formatDate(item.from) },
            { label: t("requests.details.time"), value: <bdi dir="ltr">{`${timeOfDay(item.from)} – ${timeOfDay(item.to)}`}</bdi> },
            { label: t("requests.details.hours"), value: hoursText(item.hours || 0) },
          ]
        : [
            { label: t("requests.details.amount"), value: money(item.amount) },
            { label: t("requests.details.installments"), value: item.installments || t("requests.details.atOnce") },
          ];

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
          <button type="button" className={cn(secondaryButton, "text-destructive")} onClick={() => setRejecting(true)} disabled={answering}>
            {t("requests.reject")}
          </button>
          <button type="button" className={primaryButton} onClick={() => onAnswer("approve")} disabled={answering}>
            {t("requests.approve")}
          </button>
        </>
      )
    ) : undefined;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!rejecting}
      title={typeName(t, item.kind, item.typeKey)}
      eyebrow={approving ? item.person : t("requests.details.sentOn", { date: formatDate(item.createdAt) })}
      icon={<Icon className="h-5 w-5" />}
      className="sm:max-w-md"
      footer={footer}
    >
      <div className="space-y-4">
        <span className={cn("inline-block rounded-full px-3 py-1 text-caption font-semibold", STATUS_CLASS[item.status])}>
          {t(`home.status.${item.status}`, item.status)}
        </span>

        <dl className="grid grid-cols-2 gap-2">
          {facts.map((fact) => (
            <div key={fact.label} className="rounded-2xl bg-slate-100 px-3 py-2.5">
              <dt className="text-caption text-muted-foreground">{fact.label}</dt>
              <dd className="text-body font-semibold text-foreground">{fact.value}</dd>
            </div>
          ))}
        </dl>

        {item.reason && (
          <div>
            <p className="text-caption text-muted-foreground">{t("requests.details.reason")}</p>
            <p className="break-words text-label text-foreground">{item.reason}</p>
          </div>
        )}

        {item.rejectionReason && (
          <div className="rounded-2xl bg-red-50 px-3 py-2.5">
            <p className="text-caption text-destructive">{t("requests.details.rejectionReason")}</p>
            <p className="break-words text-label text-destructive">{item.rejectionReason}</p>
          </div>
        )}

        {item.attachment && (
          <a
            href={item.attachment}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-label font-semibold text-primary"
          >
            <Paperclip className="h-4 w-4" />
            {t("requests.details.attachment")}
          </a>
        )}

        {item.steps.length > 0 && (
          <div>
            <p className="mb-2 text-caption text-muted-foreground">{t("requests.details.approvals")}</p>
            <ol className="space-y-2">
              {item.steps.map((step) => {
                const StepIcon = STEP_ICON[step.status] ?? (step.current ? Clock : Circle);

                return (
                  <li key={step.number} className="flex items-center gap-3">
                    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", STATUS_CLASS[step.status === "pending" && !step.current ? "" : step.status] ?? "bg-slate-100 text-muted-foreground")}>
                      <StepIcon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-medium text-foreground">
                        {step.name || t("requests.details.step", { number: step.number })}
                      </span>
                      <span className="block text-caption text-muted-foreground">
                        {step.current ? t("requests.details.waiting") : t(`home.status.${step.status}`, step.status)}
                      </span>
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
            className="resize-none rounded-2xl"
          />
        )}
      </div>
    </Modal>
  );
};
