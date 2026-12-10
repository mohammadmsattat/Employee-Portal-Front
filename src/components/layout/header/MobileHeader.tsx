import { useState } from "react";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import { Link } from "react-router-dom";
import NotificationsDropdown from "@/components/NotificationsDropdown";

import baseURL from "@/Api/GlobalData";

const MobileHeader = () => {
  const {
    t,
    user,
    userName,
  } = useTopbar();

  const [notificationOpen, setNotificationOpen] = useState(false);

  // Position and department, when the account has them
  const nameOf = (value: any): string =>
    typeof value === "string" ? value : value?.name || value?.title || value?.jobTitle || value?.AlternativeName || "";
  const details = [nameOf(user?.position), nameOf(user?.department)].filter(Boolean).join(" · ");

  // Get user image URL
  const getUserImage = (): string | null => {
    if (user?.profileImage) {
      // If it's a full URL, use it directly
      if (user.profileImage.startsWith('http')) {
        return user.profileImage;
      }
      // Otherwise, prepend the base URL
      return `${baseURL}${user.profileImage}`;
    }
    return null;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white md:hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <Link to="/profile" className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-portal-hover text-body font-bold text-white">
            {getUserImage() ? (
              <img src={getUserImage()!} alt="" className="h-full w-full object-cover" />
            ) : (
              userName.charAt(0)
            )}
          </div>
          <div className="min-w-0">
            <p className="text-caption font-medium text-primary">{t("homePage.welcome")}</p>
            <p className="truncate text-body font-bold text-foreground">{userName}</p>
            {details && <p className="truncate text-caption text-muted-foreground">{details}</p>}
          </div>
        </Link>

        <NotificationsDropdown open={notificationOpen} onOpenChange={setNotificationOpen} />
      </div>
    </header>
  );
};

export default MobileHeader;