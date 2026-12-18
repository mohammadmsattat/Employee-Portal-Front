// The employee changes his own password. `forced`: he must do it before using the portal
// (HR set or generated his password), so the window has no way to close.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/hooks/use-toast";
import { primaryButton, secondaryButton, inputClass, Field } from "@/components/requests/formKit";
import { useChangePasswordMutation } from "@/rtk/Auth/AuthApi";

const MIN_LENGTH = 8;

export const ChangePasswordModal = ({ forced = false, onClose }: { forced?: boolean; onClose: () => void }) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (next.length < MIN_LENGTH) return setError(t("changePassword.tooShort"));
    if (next !== again) return setError(t("changePassword.mismatch"));
    if (next === current) return setError(t("changePassword.same"));

    try {
      await changePassword({ currentPassword: current, newPassword: next }).unwrap();
      try {
        const user = JSON.parse(localStorage.getItem("user") || "null");
        if (user) localStorage.setItem("user", JSON.stringify({ ...user, mustChangePassword: false }));
      } catch {
        // the saved copy is only a convenience
      }
      toast({ title: t("changePassword.done") });
      onClose();
    } catch (err: any) {
      setError(err?.data?.code === "CURRENT_PASSWORD_WRONG" || err?.data?.message?.includes("Current password") ? t("changePassword.wrongCurrent") : t("changePassword.failed"));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      locked={forced}
      title={t(forced ? "changePassword.forcedTitle" : "changePassword.title")}
      eyebrow={forced ? t("changePassword.forcedHint") : undefined}
      footer={
        <>
          {!forced && (
            <button type="button" className={secondaryButton} onClick={onClose}>
              {t("buttons.cancel")}
            </button>
          )}
          <button type="button" className={primaryButton} onClick={submit} disabled={isLoading || !current || !next || !again}>
            {isLoading ? t("changePassword.saving") : t("changePassword.save")}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t("changePassword.current")}>
          <input type="password" autoComplete="current-password" className={inputClass} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label={t("changePassword.new")}>
          <input type="password" autoComplete="new-password" className={inputClass} value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Field label={t("changePassword.again")}>
          <input type="password" autoComplete="new-password" className={inputClass} value={again} onChange={(e) => setAgain(e.target.value)} />
        </Field>
        {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-label text-destructive">{error}</p>}
      </div>
    </Modal>
  );
};
