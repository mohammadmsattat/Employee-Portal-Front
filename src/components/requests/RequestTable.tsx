// The list on wide screens. A row opens the same details as a card on the phone.
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp } from "@/components/icons";
import { hoursText } from "@/components/home/dates";
import { formatDate, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import type { RequestItem } from "@/hooks/requests/useRequests";
import { KIND_ICON, STATUS_CLASS, dateRange, money, typeName } from "./requestText";

export type SortKey = "who" | "when" | "sent" | "status";
export type Sort = { key: SortKey; ascending: boolean } | null;

type Props = {
  items: RequestItem[];
  approving: boolean;
  sort: Sort;
  onSort: (key: SortKey) => void;
  onOpen: (item: RequestItem) => void;
};

const cell = "px-4 py-3 text-start align-middle first:rounded-s-3xl last:rounded-e-3xl";

export const RequestTable = ({ items, approving, sort, onSort, onOpen }: Props) => {
  const { t } = useTranslation();

  const columns: { label: string; sort?: SortKey }[] = [
    { label: t(approving ? "requests.columns.employee" : "requests.columns.request"), sort: "who" },
    ...(approving ? [{ label: t("requests.columns.request") }] : []),
    { label: t("requests.columns.when"), sort: "when" },
    { label: t("requests.columns.amount") },
    { label: t("requests.columns.sent"), sort: "sent" },
    ...(approving ? [] : [{ label: t("requests.columns.waitingFor") }]),
    { label: t("requests.status"), sort: "status" },
  ];

  const when = (item: RequestItem) =>
    item.kind === "leave"
      ? dateRange(item)
      : item.kind === "overtime"
        ? formatShortDate(item.from)
        : item.installments
          ? t("requests.installmentsCount", { count: item.installments })
          : t("requests.details.atOnce");

  const amount = (item: RequestItem) =>
    item.kind === "leave"
      ? t("home.days", { count: item.days })
      : item.kind === "overtime"
        ? hoursText(item.hours || 0)
        : money(item.amount);

  const request = (item: RequestItem) => {
    const Icon = KIND_ICON[item.kind];

    return (
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-body font-semibold text-foreground">{typeName(t, item.kind, item.typeKey)}</span>
          <span className="block text-caption text-muted-foreground">{t(`navigation.${item.kind}`)}</span>
        </span>
      </div>
    );
  };

  return (
    <table className="w-full border-separate border-spacing-y-1 text-label">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.label} className="border-b border-dashed border-slate-200 px-4 pb-3 text-start font-normal text-muted-foreground">
              {column.sort ? (
                <button type="button" onClick={() => onSort(column.sort!)} className="inline-flex items-center gap-1 hover:text-primary">
                  {column.label}
                  {sort?.key === column.sort &&
                    (sort.ascending ? <ChevronUp className="h-4 w-4 text-primary" /> : <ChevronDown className="h-4 w-4 text-primary" />)}
                </button>
              ) : (
                column.label
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const mine = approving && item.canAct;
          const approver = item.steps.find((step) => step.current);

          return (
            <tr
              key={item.id}
              tabIndex={0}
              onClick={() => onOpen(item)}
              onKeyDown={(e) => e.key === "Enter" && onOpen(item)}
              className={cn("cursor-pointer transition [&>td]:hover:bg-secondary", mine ? "[&>td]:bg-primary/10" : "[&>td]:bg-white")}
            >
              {approving && (
                <td className={cell}>
                  <div className="flex items-center gap-3">
                    <PersonAvatar name={item.person} image={item.personImage} />
                    <span className="text-body font-semibold text-foreground">{item.person}</span>
                  </div>
                </td>
              )}
              <td className={cell}>{request(item)}</td>
              <td className={cn(cell, "text-foreground")}>{when(item)}</td>
              <td className={cn(cell, "font-semibold text-foreground")}>{amount(item)}</td>
              <td className={cn(cell, "text-muted-foreground")}>{formatDate(item.createdAt)}</td>
              {!approving && (
                <td className={cn(cell, "text-muted-foreground")}>
                  {approver?.name ? (
                    <div className="flex items-center gap-2">
                      <PersonAvatar name={approver.name} image={approver.image} className="h-8 w-8 text-caption" />
                      <span>{approver.name}</span>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              )}
              <td className={cell}>
                <span
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-caption font-semibold",
                    mine ? "bg-primary text-white" : STATUS_CLASS[item.status],
                  )}
                >
                  <span className="h-2 w-2 rounded-full bg-current" />
                  {mine ? t("requests.review") : t(`home.status.${item.status}`, item.status)}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
