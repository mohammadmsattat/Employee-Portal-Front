import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
} from "@/rtk/Auth/AuthApi";
import { toast } from "@/hooks/use-toast";
import { authError } from "@/lib/authError";

export const CODE_LENGTH = 6;
export const MIN_PASSWORD_LENGTH = 8;

// Arabic keyboards may type ٠-٩; the code is sent with 0-9
export const toDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "")
    .slice(0, CODE_LENGTH);

/**
 * Password reset: email -> code -> new password.
 * The email and code travel between the steps in the router state.
 */
export const usePasswordReset = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();

  const stepEmail: string = state?.email || "";
  const stepCode: string = state?.code || "";

  const [email, setEmail] = useState(stepEmail || localStorage.getItem("resetEmail") || "");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const [forgotPassword, { isLoading: sendingCode }] = useForgotPasswordMutation();
  const [verifyResetCode, { isLoading: verifying }] = useVerifyResetCodeMutation();
  const [saveNewPassword, { isLoading: resetting }] = useResetPasswordMutation();

  const requestCode = async (address: string) => {
    setError("");
    try {
      await forgotPassword({ email: address }).unwrap();
      localStorage.setItem("resetEmail", address);
      toast({ title: t("auth.codeSent") });
      return true;
    } catch (err) {
      setError(authError(err, t));
      return false;
    }
  };

  const sendResetCode = async () => {
    const address = email.trim().toLowerCase();
    if (await requestCode(address)) navigate("/verify-code", { state: { email: address } });
  };

  const resendCode = () => {
    setCode("");
    requestCode(stepEmail);
  };

  const verifyCode = async () => {
    setError("");
    if (code.length !== CODE_LENGTH) return setError(t("auth.errors.code"));

    try {
      await verifyResetCode({ email: stepEmail, resetCode: code }).unwrap();
      navigate("/new-password", { state: { email: stepEmail, code } });
    } catch (err) {
      setError(authError(err, t, { 400: "auth.errors.code" }));
    }
  };

  const resetPassword = async () => {
    setError("");
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return setError(t("auth.errors.shortPassword", { count: MIN_PASSWORD_LENGTH }));
    }
    if (newPassword !== confirmPassword) return setError(t("auth.errors.mismatch"));

    try {
      await saveNewPassword({ email: stepEmail, resetCode: stepCode, newPassword }).unwrap();
      localStorage.removeItem("resetEmail");
      toast({ title: t("auth.passwordChanged") });
      navigate("/login", { replace: true });
    } catch (err) {
      setError(authError(err, t, { 400: "auth.errors.codeExpired" }));
    }
  };

  return {
    stepEmail,
    stepCode,
    email,
    setEmail,
    code,
    setCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    sendingCode,
    verifying,
    resetting,
    sendResetCode,
    resendCode,
    verifyCode,
    resetPassword,
    t,
  };
};
