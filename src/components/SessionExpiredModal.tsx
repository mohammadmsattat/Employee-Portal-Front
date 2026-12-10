import { ShieldAlert } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { endSession } from "@/rtk/session";

export const SessionExpiredModal = ({ isOpen }: { isOpen: boolean }) => (
  <Modal
    open={isOpen}
    onClose={endSession}
    locked
    title="Session Expired"
    icon={<ShieldAlert className="h-5 w-5" />}
    tone="danger"
    overlayClassName="z-[9999]"
    className="sm:max-w-md"
    footer={
      <Button onClick={endSession} className="w-full h-12 rounded-xl bg-blue-600 text-white hover:bg-blue-700">
        Back to Login
      </Button>
    }
  >
    <p className="text-sm text-slate-500">
      For security reasons, you have been automatically logged out. Please log in again to continue.
    </p>
  </Modal>
);
