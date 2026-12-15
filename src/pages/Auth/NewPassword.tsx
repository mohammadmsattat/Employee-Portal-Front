import { Link, Navigate } from "react-router-dom";
import { Lock } from "@/components/icons";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthButton, AuthField, FormError, authLinkClass } from "@/components/auth/fields";
import { MIN_PASSWORD_LENGTH, usePasswordReset } from "@/hooks/Auth/usePasswordReset";

export const NewPassword = () => {
  const {
    stepEmail,
    stepCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    resetting,
    resetPassword,
    error,
    t,
  } = usePasswordReset();

  if (!stepEmail || !stepCode) return <Navigate to="/forgot-password" replace />;

  return (
    <AuthLayout title={t("newPassword.title")} subtitle={t("newPassword.subtitle")}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          resetPassword();
        }}
      >
        <AuthField
          label={t("newPassword.newPassword")}
          icon={Lock}
          type="password"
          autoComplete="new-password"
          placeholder={t("auth.minLength", { count: MIN_PASSWORD_LENGTH })}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <AuthField
          label={t("newPassword.confirmPassword")}
          icon={Lock}
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <FormError message={error} />
        <AuthButton loading={resetting}>
          {t(resetting ? "newPassword.resetting" : "newPassword.resetPassword")}
        </AuthButton>
        <div className="text-center">
          <Link to="/login" className={authLinkClass}>
            {t("forgotPassword.backToLogin")}
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};
