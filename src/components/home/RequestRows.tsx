// Rows for the "my requests" and "waiting for approval" cards.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AdvanceIcon, LeaveIcon, OvertimeIcon } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import type { HomeRequest, RequestKind } from "@/hooks/home/useHome";

const KIND_ICONS = { leave: LeaveIcon, overtime: OvertimeIcon, advance: AdvanceIcon };

const STATUS_CLASS: Record<string, string> = {
  approved: "bg-green-100 text-status-approved",
  rejected: "bg-red-50 text-destructive",
  pending: "bg-amber-100 text-amber-700",
};

export default function RequestRows({ requests, approvals }: { requests: HomeRequest[]; approvals?: boolean }) {
  const { t, i18n } = useTranslation();

  const amountOf = (request: HomeRequest) =>
    request.kind === "leave"
      ? t("home.days", { count: Number(request.days) })
      : request.kind === "overtime"
        ? t("home.hours", { count: Number(request.hours) })
        : Number(request.amount).toLocaleString("en-US");

  return (
    <ul className="space-y-2">
      {requests.map((request) => {
        const Icon = KIND_ICONS[request.kind];

        return (
          <li key={request.id}>
            <Link
              to={`/requests?highlight=${request.id}`}
              className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 transition hover:bg-secondary"
            >
              {approvals ? (
                <PersonAvatar name={request.person} image={request.personImage} className="h-10 w-10" />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Icon className="h-5 w-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label font-semibold text-foreground">
                  {approvals && request.person ? request.person : t(`navigation.${request.kind}`)}
                </span>
                <span className="block truncate text-caption text-muted-foreground">
                  {approvals ? `${t(`navigation.${request.kind}`)} · ` : ""}
                  {amountOf(request)} ·{" "}
                  {new Date(request.createdAt).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })}
                </span>
              </span>
              {!approvals && (
                <span className={`shrink-0 rounded-full px-3 py-1 text-caption font-semibold ${STATUS_CLASS[request.status] ?? "bg-muted text-muted-foreground"}`}>
                  {t(`home.status.${request.status}`, request.status)}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
