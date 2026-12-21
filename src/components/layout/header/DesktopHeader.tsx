import { useEffect, useRef, useState } from "react";
import { useSlidingPill } from "@/hooks/useSlidingPill";
import { Link, useLocation } from "react-router-dom";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import NotificationsDropdown from "@/components/NotificationsDropdown";
import logo from "../../../../public/logo.png";

import { SignOutIcon } from "@/components/icons";
import { isPathActive, NAV_ITEMS } from "@/config/navigation";
import LanguageToggle from "@/components/LanguageToggle";
import ThemeToggle from "@/components/ThemeToggle";

const DesktopHeader = () => {
  const {
    t,
    i18n,
    user,
    userName,
    handleLogout,
  } = useTopbar();
  const { pathname } = useLocation();
  const activeItem = NAV_ITEMS.find((item) => isPathActive(pathname, item));
  const pill = useSlidingPill(activeItem?.to);

  const [notificationOpen, setNotificationOpen] = useState(false);

  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (headerRef.current && !headerRef.current.contains(target)) {
        setNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <header ref={headerRef} className="pointer-events-none fixed inset-x-0 top-0 z-50 hidden px-4 pt-3 sm:px-6 md:flex md:px-8 xl:px-10">
        <div className="pointer-events-auto mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3 rounded-[32px] bg-white py-2 ps-5 pe-2 shadow-[0_10px_32px_-12px_rgba(30,50,110,0.28)] ring-1 ring-slate-200/60">
          {/* BRAND */}
          <Link to="/" className="flex h-14 shrink-0 items-center gap-3 lg:pe-4">
            <img src={logo} alt="SmartHR" className="h-10 w-10 rounded-full object-contain" />
            <span className="hidden text-title font-semibold tracking-[-0.03em] text-foreground lg:inline">SmartHR</span>
          </Link>

          {/* NAVIGATION */}
          <nav ref={pill.box as any} className="relative flex items-center gap-1 rounded-full bg-secondary/60 p-1.5">
            {pill.indicator}
            {NAV_ITEMS.map((item) => {
              const active = isPathActive(pathname, item);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  ref={pill.setItem(item.to)}
                  className={`relative flex h-11 items-center gap-2 rounded-full px-4 text-body font-medium transition lg:px-5 ${
                    active ? "text-primary-foreground" : "text-foreground hover:bg-white"
                  }`}
                >
                  <item.icon className="hidden h-[18px] w-[18px] shrink-0 lg:block" />
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>

          {/* ACTIONS */}
          <div className="flex items-center gap-2">
            {/* one soft pill for the small buttons */}
            <div className="flex items-center gap-1 rounded-full bg-secondary/60 p-1.5 [&_.icon-btn]:!h-11 [&_.icon-btn]:border-transparent [&_div.relative>.icon-btn]:!w-11">
              <ThemeToggle className="h-11 w-11" />
              <LanguageToggle
                className="icon-btn h-11 w-11 justify-center border-transparent bg-transparent hover:bg-white lg:!w-auto lg:min-w-[104px] lg:px-4"
                labelClassName="hidden lg:inline"
              />
              <NotificationsDropdown
                open={notificationOpen}
                onOpenChange={(value) => {
                  setNotificationOpen(value);
                }}
              />

              {/* SIGN OUT: one tap, no menu */}
              <button
                type="button"
                onClick={handleLogout}
                title={t("navigation.signOut")}
                aria-label={t("navigation.signOut")}
                className="icon-btn !w-11 hover:text-destructive"
              >
                <SignOutIcon className="rtl:-scale-x-100" />
              </button>
            </div>

            {/* PROFILE: the whole pill opens My profile; name and today's date live here */}
            <Link
              to="/profile"
              title={t("navigation.myProfile")}
              className={`flex h-14 items-center gap-3 rounded-full bg-secondary/60 p-1 transition hover:bg-secondary xl:pe-6 ${
                pathname.startsWith("/profile") ? "ring-2 ring-foreground" : ""
              }`}
            >
              <PersonAvatar name={userName} image={user?.profileImage} className="h-12 w-12 ring-2 ring-white" />
              <span className="hidden min-w-0 text-start xl:block">
                <span className="block max-w-[150px] truncate text-label font-semibold leading-tight text-foreground">{userName}</span>
                <span className="block text-caption leading-tight text-muted-foreground">
                  {new Date().toLocaleDateString(i18n.language, { weekday: "short", day: "numeric", month: "short" })}
                </span>
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div className="h-[92px]" />
    </>
  );
};

export default DesktopHeader;
