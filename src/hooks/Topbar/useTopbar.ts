import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSignOut } from "@/hooks/Auth/useSignOut";

export const useTopbar = () => {
  const { t, i18n } = useTranslation();

  const user = useMemo(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  }, []);

  const userName = user?.fullName || t("navigation.name");
  const userEmail = user?.email || "";
  const userInitials = userName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const { signOut: handleLogout } = useSignOut();

  return { t, i18n, user, userName, userEmail, userInitials, handleLogout };
};
