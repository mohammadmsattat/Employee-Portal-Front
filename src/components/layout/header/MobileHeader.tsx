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
    <header className="px-3 pt-4 md:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-caption uppercase tracking-wide text-muted-foreground">{t("homePage.welcome")}</p>
          <p className="truncate text-[26px] font-light leading-tight tracking-[-0.02em] text-foreground">{userName}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle className="border-0 bg-white" />
          <NotificationsDropdown open={notificationOpen} onOpenChange={setNotificationOpen} />
          <Link to="/profile" aria-label={userName}>
            <PersonAvatar name={userName} image={user?.profileImage} className="h-11 w-11" />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;