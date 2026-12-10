// hooks/usePasswordReset.ts
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
} from "@/rtk/Auth/AuthApi";
import { toast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

/**
 * Custom hook to handle the password reset flow
 * Steps:
 * 1. Send reset code to email
 * 2. Verify the code
 * 3. Reset the password
 */
export const usePasswordReset = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // ===== Form State =====
  const [email, setEmail] = useState<string>(
    localStorage.getItem("resetEmail") || "",
  );
  const [code, setCode] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");

  // ===== Mutations =====
  const [forgotPasswordMutation, { isLoading: sendingCode }] =
    useForgotPasswordMutation();
  const [verifyCodeMutation, { isLoading: verifying }] =
    useVerifyResetCodeMutation();
  const [resetPasswordMutation, { isLoading: resetting }] =
    useResetPasswordMutation();

  // ===== Step 1: Send Reset Code =====
  const sendResetCode = async () => {
    if (!email) {
      toast({ title: "Email is required", variant: "destructive" });
      return;
    }

    try {
      await forgotPasswordMutation({ email }).unwrap();
      localStorage.setItem("resetEmail", email);
      toast({ title: "Reset code sent to your email" });
      navigate("/verify-code", { state: { email } });
    } catch (err: any) {
      console.error(err);
      toast({ title: err?.data?.message || "Failed to send reset code", variant: "destructive" });
    }
  };

  // ===== Step 2: Verify Reset Code =====
  const verifyCode = async () => {
    if (!email || !code) {
      toast({ title: "Email and code are required", variant: "destructive" });
      return;
    }

    try {
      await verifyCodeMutation({ email, resetCode: code }).unwrap();
      toast({ title: "Code verified successfully" });
      navigate("/new-password", { state: { email } });
    } catch (err: any) {
      console.error(err);
      toast({ title: err?.data?.message || "Verification failed", variant: "destructive" });
    }
  };

  // ===== Step 3: Reset Password =====
  const resetPassword = async () => {
    if (!email) {
      toast({ title: "Email is missing", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    try {
      await resetPasswordMutation({ email, newPassword }).unwrap();
      toast({ title: "Password reset successfully" });
      navigate("/login");
    } catch (err: any) {
      console.error(err);
      toast({ title: err?.data?.message || "Failed to reset password", variant: "destructive" });
    }
  };

  // ===== Return Hook State & Actions =====
  return {
    email,
    setEmail,
    code,
    setCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    sendingCode,
    verifying,
    resetting,
    sendResetCode,
    verifyCode,
    resetPassword,
    t,
  };
};
