// "What do you need?" Three big choices, each opens its own short form.
import { useTranslation } from "react-i18next";
import { ChevronRight, Plus } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import type { RequestKind } from "@/hooks/requests/useRequests";
import { KIND_ICON } from "./requestText";

export const NewRequestModal = ({ onClose, onPick }: { onClose: () => void; onPick: (kind: RequestKind) => void }) => {
  const { t } = useTranslation();

  return (
    <Modal
      soft open onClose={onClose} dismissible title={t("requests.new")} icon={<Plus className="h-5 w-5" />} className="sm:max-w-md">
      <ul className="space-y-2">
        {(["leave", "overtime", "advance"] as const).map((kind) => {
          const Icon = KIND_ICON[kind];

          return (
            <li key={kind}>
              <button
                type="button"
                onClick={() => onPick(kind)}
                className="flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-start transition hover:bg-secondary"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-foreground">{t(`navigation.${kind}`)}</span>
                  <span className="block text-caption text-muted-foreground">{t(`requests.about.${kind}`)}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground rtl:-scale-x-100" />
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
};
