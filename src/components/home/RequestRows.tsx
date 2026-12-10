// Rows for the "my requests" and "waiting for approval" cards.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AdvanceIcon, LeaveIcon, OvertimeIcon } from "@/components/icons";
import type { HomeRequest, RequestKind } from "@/hooks/home/useHome";

const KINDS: Record<RequestKind, { icon: typeof LeaveIcon; mine: string; approvals: string }> = {
  leave: { icon: LeaveIcon, mine: "/leaves/Leaves", approvals: "/leaves/manager-leave-requests" },
  overtime: {
    icon: OvertimeIcon,
    mine: "/overtime/my-overtime-requests",
    approvals: "/overtime/my-overtime-requests?tab=approvals",
  },
  advance: {
    icon: AdvanceIcon,
    mine: "/advance/my-advance-requests",
    approvals: "/advance/my-advance-requests?tab=approvals",
  },
};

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
        const kind = KINDS[request.kind];
        const Icon = kind.icon;

        return (
          <li key={request.id}>
            <Link
              to={approvals ? kind.approvals : kind.mine}
              className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 transition hover:bg-secondary"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                <Icon className="h-5 w-5" />
              </span>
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
