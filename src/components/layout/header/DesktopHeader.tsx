import { useEffect, useRef, useState } from "react";
import { useSlidingPill } from "@/hooks/useSlidingPill";
import { Link, useLocation } from "react-router-dom";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import NotificationsDropdown from "@/components/NotificationsDropdown";
import logo from "../../../../public/logo.png";

import { ProfileIcon, SignOutIcon } from "@/components/icons";
import { isPathActive, NAV_ITEMS } from "@/config/navigation";
import LanguageToggle from "@/components/LanguageToggle";

const DesktopHeader = () => {
  const {
    t,
    user,
    userName,
    userEmail,
    handleLogout,
  } = useTopbar();
  const { pathname } = useLocation();
  const activeItem = NAV_ITEMS.find((item) => isPathActive(pathname, item));
  const pill = useSlidingPill(activeItem?.to);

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
                title={userName}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white/60 text-foreground transition hover:bg-white"
              >
                <PersonAvatar name={userName} image={user?.profileImage} className="h-12 w-12" />
              </button>

              {profileOpen && (
                <div className="absolute end-0 mt-3 w-72 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.12)]">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
                    <PersonAvatar name={userName} image={user?.profileImage} className="h-12 w-12" />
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
                      className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <ProfileIcon className="h-4 w-4 text-slate-500" />
                      {t("navigation.myProfile")}
                    </Link>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <SignOutIcon className="h-4 w-4" />
                      {t("navigation.signOut")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="h-[72px]" />
    </>
  );
};

export default DesktopHeader;
