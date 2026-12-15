// One request in the list: only what is needed at first sight. Tap for the rest.
import { useTranslation } from "react-i18next";
import { ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import type { RequestItem } from "@/hooks/requests/useRequests";
import { KIND_ICON, STATUS_CLASS, summaryLine, typeName } from "./requestText";

type Props = {
  item: RequestItem;
  /** In the approvals list the person comes first. */
  approving?: boolean;
  onOpen: () => void;
};

export const RequestCard = ({ item, approving, onOpen }: Props) => {
  const { t } = useTranslation();
  const Icon = KIND_ICON[item.kind];
  const type = typeName(t, item.kind, item.typeKey);

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex w-full items-center gap-3 rounded-3xl bg-white px-3 py-3 text-start transition hover:bg-secondary max-md:rounded-[22px] max-md:px-4 max-md:py-4 sm:px-4",
          approving && item.canAct && "ring-2 ring-primary/30",
        )}
      >
        {approving ? (
          <PersonAvatar name={item.person} image={item.personImage} />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary max-md:h-11 max-md:w-11">
            <Icon className="h-5 w-5" />
          </span>
        )}

        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold text-foreground max-md:text-label">{approving ? item.person : type}</span>
          {approving && <span className="block truncate text-caption text-muted-foreground max-md:hidden">{type}</span>}
          <span className="block truncate text-label text-muted-foreground max-md:text-caption">
            {approving && <span className="md:hidden">{type} · </span>}
            {summaryLine(t, item)}
          </span>
        </span>

        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-caption font-semibold",
            approving && item.canAct ? "bg-primary text-white" : STATUS_CLASS[item.status],
          )}
        >
          {approving && item.canAct ? t("requests.review") : t(`home.status.${item.status}`, item.status)}
        </span>
        <ChevronRight className="hidden h-5 w-5 shrink-0 text-muted-foreground rtl:-scale-x-100 sm:block" />
      </button>
    </li>
  );
};
