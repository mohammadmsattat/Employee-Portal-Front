import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useHrLoginMutation } from "@/rtk/Auth/AuthApi";
import { authError } from "@/lib/authError";
import { startSession } from "@/rtk/session";

export const useLogin = () => {
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [companies, setCompanies] = useState<any[]>([]);
  const [selectionToken, setSelectionToken] = useState("");

  const [logIn, { isLoading }] = useHrLoginMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const res: any = await logIn({ email: email.trim().toLowerCase(), password }).unwrap();

      // One email can belong to several companies
      if (res.needCompanySelection && res.companies) {
        setCompanies(res.companies);
        setSelectionToken(res.selectionToken || "");
        return;
      }

      if (res.token && res.data) {
        startSession(res.data, res.token);
        window.location.replace("/");
        return;
      }

      setError(t("auth.errors.server"));
    } catch (err) {
      setError(
        authError(err, t, {
          400: "auth.errors.credentials",
          401: "auth.errors.credentials",
          403: "auth.errors.inactive",
        }),
      );
    }
  };

  // Back from the company list, optionally with a reason to show
  const handleBackToLogin = (message = "") => {
    setCompanies([]);
    setSelectionToken("");
    setPassword("");
    setError(message);
  };

  return {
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
  };
};
