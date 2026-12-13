import { useState } from "react";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import { Link } from "react-router-dom";
import NotificationsDropdown from "@/components/NotificationsDropdown";
import ThemeToggle from "@/components/ThemeToggle";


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

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/70 backdrop-blur-xl md:hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <Link to="/profile" className="flex min-w-0 items-center gap-3">
          <PersonAvatar name={userName} image={user?.profileImage} className="h-12 w-12" />
          <div className="min-w-0">
            <p className="text-caption font-medium text-primary">{t("homePage.welcome")}</p>
            <p className="truncate text-body font-bold text-foreground">{userName}</p>
            {details && <p className="truncate text-caption text-muted-foreground">{details}</p>}
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle className="border-0 bg-white" />
          <NotificationsDropdown open={notificationOpen} onOpenChange={setNotificationOpen} />
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;