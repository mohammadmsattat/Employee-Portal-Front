import type { TFunction } from "i18next";

// Turns a failed sign-in or password request into a message for the user.
export const authError = (err: any, t: TFunction, byStatus: Record<number, string> = {}) => {
  if (err?.status === "FETCH_ERROR") return t("auth.errors.connection");
  if (err?.status === 429) return t("auth.errors.tooMany");
  return t(byStatus[err?.status] ?? "auth.errors.server");
};
