import { useState } from "react";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useHeaderContent } from "@/hooks/usePageHeader";
import NotificationsDropdown from "@/components/NotificationsDropdown";
import ThemeToggle from "@/components/ThemeToggle";


const MobileHeader = () => {
  const {
    t,
    user,
    userName,
  } = useTopbar();

  const { i18n } = useTranslation();
  const page = useHeaderContent();
  const date = new Date().toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" });
  const [notificationOpen, setNotificationOpen] = useState(false);

  return (
    <header className="px-3 pt-3 md:hidden">
      {/* the one colour on the page: the same blue as the Check In button */}
      <div className="flex items-center justify-between gap-3 rounded-[28px] bg-[linear-gradient(135deg,hsl(223_52%_42%),hsl(223_54%_58%))] px-4 py-3.5 shadow-[0_10px_30px_-12px_hsl(223_52%_42%/0.6)] ring-1 ring-white/20">
        <div className="min-w-0">
          <p className="truncate text-caption uppercase tracking-wide text-[#fff]/70">{page ? page.subtitle || date : t("homePage.welcome")}</p>
          <p className="truncate text-[24px] font-light leading-tight tracking-[-0.02em] text-[#fff]">{page ? page.title : userName?.split(" ")[0]}</p>
          {!page && <p className="mt-0.5 truncate text-caption text-[#fff]/70">{date}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle className="border-0 bg-white" />
          <NotificationsDropdown open={notificationOpen} onOpenChange={setNotificationOpen} />
          <Link to="/profile" aria-label={userName}>
            <PersonAvatar name={userName} image={user?.profileImage} className="h-11 w-11 ring-2 ring-white/50" />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;