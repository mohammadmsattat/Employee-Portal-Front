import { Link } from "react-router-dom";
import { Mail } from "@/components/icons";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthButton, AuthField, FormError, authLinkClass } from "@/components/auth/fields";
import { usePasswordReset } from "@/hooks/Auth/usePasswordReset";

export const ForgotPassword = () => {
  const { email, setEmail, sendResetCode, sendingCode, error, t } = usePasswordReset();

  return (
    <AuthLayout title={t("forgotPassword.title")} subtitle={t("forgotPassword.subtitle")}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          sendResetCode();
        }}
      >
        <AuthField
          label={t("forgotPassword.email")}
          icon={Mail}
          type="email"
          autoComplete="username"
          placeholder={t("forgotPassword.emailPlaceholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <FormError message={error} />
        <AuthButton loading={sendingCode}>
          {t(sendingCode ? "forgotPassword.sending" : "forgotPassword.sendCode")}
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
