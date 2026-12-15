// How a request is written on its card and in its details.
import type { TFunction } from "i18next";
import i18n from "@/i18n";
import { hoursText } from "@/components/home/dates";
import { formatShortDate } from "@/lib/format";
import { AdvanceIcon, LeaveIcon, OvertimeIcon } from "@/components/icons";
import type { RequestItem, RequestKind } from "@/hooks/requests/useRequests";

export const KIND_ICON = { leave: LeaveIcon, overtime: OvertimeIcon, advance: AdvanceIcon };

export const STATUS_CLASS: Record<string, string> = {
  approved: "bg-green-100 text-status-approved",
  rejected: "bg-red-50 text-destructive",
  pending: "bg-amber-100 text-amber-700",
};

export const typeName = (t: TFunction, kind: RequestKind, typeKey: string) => {
  const name = typeKey ? t(`requests.types.${kind}.${typeKey}`, typeKey) : "";
  return name || t(`navigation.${kind}`);
};

export const money = (value?: number) => Number(value || 0).toLocaleString("en-US");

export const timeOfDay = (value?: string) =>
  value
    ? new Date(value).toLocaleTimeString(i18n.language === "ar" ? "ar-u-nu-latn" : "en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "—";

export const dateRange = (item: RequestItem) => {
  const from = formatShortDate(item.from);
  const to = formatShortDate(item.to);
  return from === to ? from : `${from} – ${to}`;
};

/** The one line that says what was asked: when and how much. */
export const summaryLine = (t: TFunction, item: RequestItem) => {
  if (item.kind === "leave") return `${dateRange(item)} · ${t("home.days", { count: item.days })}`;
  if (item.kind === "overtime") return `${formatShortDate(item.from)} · ${hoursText(item.hours || 0)}`;
  return item.installments
    ? `${money(item.amount)} · ${t("requests.installmentsCount", { count: item.installments })}`
    : money(item.amount);
};
