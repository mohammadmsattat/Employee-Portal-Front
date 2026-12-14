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

  return (
    <header className="sticky top-2 z-50 mx-3 mt-2 md:hidden">
      <div className="flex items-center justify-between gap-2 rounded-full border border-white/70 bg-white/70 py-1.5 pe-1.5 ps-1.5 shadow-[0_12px_34px_-12px_rgba(54,76,128,0.35)] backdrop-blur-xl">
        <Link to="/profile" className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar name={userName} image={user?.profileImage} className="h-9 w-9" />
          <div className="min-w-0">
            <p className="text-caption leading-tight text-muted-foreground">{t("homePage.welcome")}</p>
            <p className="truncate text-label font-bold leading-tight text-foreground">{userName}</p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <ThemeToggle className="border-0 bg-white" />
          <NotificationsDropdown open={notificationOpen} onOpenChange={setNotificationOpen} />
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;