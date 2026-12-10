import { Link, Navigate } from "react-router-dom";
import { Lock, Mail } from "@/components/icons";
import AuthLayout from "@/components/auth/AuthLayout";
import { AuthButton, AuthField, FormError, authLinkClass } from "@/components/auth/fields";
import { useLogin } from "@/hooks/Auth/useLogin";
import { getSessionExpiry } from "@/rtk/session";
import { SelectCompany } from "./SelectCompany";

const Login = () => {
  const {
    email,
    setEmail,
    password,
    setPassword,
    error,
    isLoading,
    handleSubmit,
    t,
    companies,
    selectionToken,
    handleBackToLogin,
  } = useLogin();

  // Already signed in
  if (getSessionExpiry() > Date.now()) return <Navigate to="/" replace />;

  if (companies.length > 0) {
    return (
      <AuthLayout title={t("auth.selectCompany")} subtitle={t("auth.selectCompanyHint")}>
        <SelectCompany companies={companies} selectionToken={selectionToken} onBack={handleBackToLogin} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t("login.title")} subtitle={t("login.subtitle")} showCards>
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          label={t("login.email")}
          icon={Mail}
          type="email"
          name="email"
          autoComplete="username"
          placeholder={t("login.emailPlaceholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          label={t("login.password")}
          icon={Lock}
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          action={
            <Link to="/forgot-password" className={authLinkClass}>
              {t("login.forgotPassword")}
            </Link>
          }
        />
        <FormError message={error} />
        <AuthButton loading={isLoading}>{t(isLoading ? "login.signingIn" : "login.signIn")}</AuthButton>
      </form>
    </AuthLayout>
  );
};

export default Login;
