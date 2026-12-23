import { useTranslation } from "react-i18next";
import { ShieldAlert } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { endSession } from "@/rtk/session";

export const SessionExpiredModal = ({ isOpen }: { isOpen: boolean }) => {
  const { t } = useTranslation();

  return (
  <Modal
    open={isOpen}
    onClose={endSession}
    locked
    title={t("auth.sessionExpired")}
    icon={<ShieldAlert className="h-5 w-5" />}
    tone="danger"
    overlayClassName="z-[9999]"
    className="sm:max-w-md"
    footer={
      <Button onClick={endSession} className="h-12 w-full">
        {t("auth.backToLogin")}
      </Button>
    }
  >
    <p className="text-sm text-slate-500">
      {t("auth.sessionExpiredText")}
    </p>
  </Modal>
  );
};
