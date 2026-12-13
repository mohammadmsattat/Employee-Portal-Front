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
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 hidden bg-[#e4e7ee]/70 px-4 py-3 backdrop-blur-xl sm:px-6 md:flex md:px-8 xl:px-10">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3">
          {/* BRAND */}
          <Link to="/" className="flex h-12 shrink-0 items-center gap-2 rounded-full border border-slate-400/50 px-2 lg:pe-5">
            <img src={logo} alt="SmartHR" className="h-8 w-8 rounded-full object-contain" />
            <span className="hidden text-section font-semibold text-foreground lg:inline">SmartHR</span>
          </Link>

          {/* NAVIGATION */}
          <nav ref={pill.box as any} className="relative flex items-center gap-0.5 rounded-full bg-white/60 p-1">
            {pill.indicator}
            {NAV_ITEMS.map((item) => {
              const active = isPathActive(pathname, item);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  ref={pill.setItem(item.to)}
                  className={`relative flex h-10 items-center rounded-full px-3 text-label font-medium transition lg:px-6 ${
                    active ? "text-primary-foreground" : "text-foreground hover:bg-white"
                  }`}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>

          {/* ACTIONS */}
          <div className="flex items-center gap-2">
            <LanguageToggle
              className="h-12 w-12 justify-center border-0 bg-white/60 px-0 hover:bg-white lg:w-auto lg:px-5"
              labelClassName="hidden lg:inline"
            />
            <NotificationsDropdown
              open={notificationOpen}
              onOpenChange={(value) => {
                setNotificationOpen(value);
                if (value) {
                          }
              }}
            />

            {/* SIGN OUT: one tap, no menu */}
            <button
              type="button"
              onClick={handleLogout}
              title={t("navigation.signOut")}
              aria-label={t("navigation.signOut")}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/60 text-foreground transition hover:bg-white hover:text-destructive"
            >
              <SignOutIcon className="h-[18px] w-[18px] rtl:-scale-x-100" />
            </button>

            {/* PROFILE: the whole pill opens My profile; name and today's date live here */}
            <Link
              to="/profile"
              title={t("navigation.myProfile")}
              className={`flex h-12 items-center gap-3 rounded-full bg-white/60 ps-0 transition hover:bg-white xl:pe-5 ${
                pathname.startsWith("/profile") ? "ring-2 ring-foreground" : ""
              }`}
            >
              <PersonAvatar name={userName} image={user?.profileImage} className="h-12 w-12" />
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

      <div className="h-[72px]" />
    </>
  );
};

export default DesktopHeader;
