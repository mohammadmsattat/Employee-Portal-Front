// The approved overtime, opened from the "approved overtime" number: the total, then each day.
import { useTranslation } from "react-i18next";
import { OvertimeIcon } from "@/components/icons";
import { Empty } from "@/components/home/HomeCard";
import { hoursText } from "@/components/home/dates";
import { Modal } from "@/components/ui/modal";
import { formatShortDate } from "@/lib/format";
import type { RequestItem } from "@/hooks/requests/useRequests";
import { timeOfDay, typeName } from "./requestText";

export const OvertimeModal = ({ items, onClose }: { items: RequestItem[]; onClose: () => void }) => {
  const { t } = useTranslation();
  const total = items.reduce((sum, item) => sum + (item.hours || 0), 0);

  return (
    <Modal
      soft
      open
      onClose={onClose}
      dismissible
      title={t("requests.numbers.overtime")}
      icon={<OvertimeIcon className="h-5 w-5" />}
      meta={items.length ? <p className="text-label font-semibold text-muted-foreground">{hoursText(total)}</p> : undefined}
      className="sm:max-w-md"
    >
      {items.length ? (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-body font-semibold text-foreground">{formatShortDate(item.from)}</p>
                <p className="truncate text-caption text-muted-foreground">
                  {typeName(t, item.kind, item.typeKey)} · <bdi>{timeOfDay(item.from)}</bdi> – <bdi>{timeOfDay(item.to)}</bdi>
                </p>
              </div>
              <span className="shrink-0 text-label font-semibold text-foreground">{hoursText(item.hours || 0)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text={t("requests.noOvertime")} />
      )}
    </Modal>
  );
};
