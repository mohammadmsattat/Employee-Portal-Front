import { Link, Navigate } from "react-router-dom";
import { KeyRound } from "@/components/icons";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthButton, AuthField, FormError, authLinkClass } from "@/components/auth/fields";
import { CODE_LENGTH, toDigits, usePasswordReset } from "@/hooks/Auth/usePasswordReset";

export const VerifyCode = () => {
  const { stepEmail, code, setCode, verifying, sendingCode, verifyCode, resendCode, error, t } = usePasswordReset();

  if (!stepEmail) return <Navigate to="/forgot-password" replace />;

  return (
    <AuthLayout title={t("verifyCode.title")} subtitle={t("verifyCode.subtitle")}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          verifyCode();
        }}
      >
        <AuthField
          label={stepEmail}
          icon={KeyRound}
          inputMode="numeric"
          autoComplete="one-time-code"
          dir="ltr"
          autoFocus
          placeholder={"•".repeat(CODE_LENGTH)}
          value={code}
          onChange={(e) => setCode(toDigits(e.target.value))}
          className="px-12 text-center indent-[0.5em] text-title font-bold tracking-[0.5em] rtl:px-12"
        />
        <FormError message={error} />
        <AuthButton loading={verifying}>{t(verifying ? "verifyCode.verifying" : "verifyCode.verify")}</AuthButton>
        <div className="flex items-center justify-between">
          <button type="button" onClick={resendCode} disabled={sendingCode} className={`${authLinkClass} disabled:opacity-60`}>
            {t(sendingCode ? "forgotPassword.sending" : "auth.resend")}
          </button>
          <Link to="/login" className={authLinkClass}>
            {t("forgotPassword.backToLogin")}
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};
