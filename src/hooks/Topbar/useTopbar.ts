import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSignOut } from "@/hooks/Auth/useSignOut";

export const useTopbar = () => {
  const { t } = useTranslation();
  const location = useLocation();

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

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  const { signOut: handleLogout } = useSignOut();

  return { t, user, userName, userEmail, userInitials, isActive, handleLogout };
};
