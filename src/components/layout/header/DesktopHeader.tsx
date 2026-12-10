import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import NotificationsDropdown from "@/components/NotificationsDropdown";
import logo from "../../../../public/logo.png";

import { User, LogOut } from "lucide-react";
import { isPathActive, NAV_ITEMS } from "@/config/navigation";
import LanguageToggle from "@/components/LanguageToggle";

const DesktopHeader = () => {
  const {
    t,
    userName,
    userEmail,
    userInitials,
    handleLogout,
  } = useTopbar();
  const { pathname } = useLocation();

  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (headerRef.current && !headerRef.current.contains(target)) {
        setProfileOpen(false);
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
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 hidden px-4 pt-3 sm:px-6 md:flex lg:px-8">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 rounded-full border border-slate-200 bg-white/95 px-3 shadow-[0_8px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl">
          {/* BRAND */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5 rounded-full lg:border lg:border-input lg:py-1 lg:pe-4 lg:ps-1">
            <img src={logo} alt="SmartHR" className="h-9 w-9 rounded-full object-contain" />
            <span className="hidden text-label font-bold text-foreground lg:inline">SmartHR</span>
          </Link>

          {/* NAVIGATION */}
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(pathname, item);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={t(item.labelKey)}
                  className={`flex h-10 items-center justify-center gap-2 rounded-full px-3.5 text-label font-semibold transition lg:px-5 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_8px_18px_rgba(10,102,232,0.28)]"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 lg:hidden xl:block" />
                  <span className="hidden lg:inline">{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          {/* ACTIONS */}
          <div className="flex items-center gap-4">
            <NotificationsDropdown
              open={notificationOpen}
              onOpenChange={(value) => {
                setNotificationOpen(value);
                if (value) {
                  setProfileOpen(false);
                }
              }}
            />

            {/* PROFILE */}
            <div ref={profileRef} className="relative">
              <button
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotificationOpen(false);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-slate-100"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-blue-50 font-bold text-blue-700">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
              </button>

              {profileOpen && (
                <div className="absolute end-0 mt-3 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.12)]">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src="" />
                      <AvatarFallback className="bg-blue-50 text-sm font-bold text-blue-700">
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {userName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {userEmail}
                      </p>
                    </div>
                  </div>

                  <div className="p-2">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <User className="h-4 w-4 text-slate-500" />
                      {t("navigation.myProfile")}
                    </Link>
                    <LanguageToggle className="my-1 w-full justify-center" />
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      {t("navigation.signOut")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="h-[76px]" />
    </>
  );
};

export default DesktopHeader;
