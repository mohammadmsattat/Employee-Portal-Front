import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AdvanceIcon,
  AttendanceIcon,
  CheckInIcon,
  HomeIcon,
  LeaveIcon,
  MoreIcon,
  OvertimeIcon,
  ProfileIcon,
  ProjectsIcon,
  RequestsIcon,
  SignOutIcon,
  TasksIcon,
  X,
  ChevronRight,
} from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import LanguageToggle from "@/components/LanguageToggle";
import { isPathActive, NAV_ITEMS } from "@/config/navigation";
import { useSignOut } from "@/hooks/Auth/useSignOut";

interface BottombarProps {
  openModal: (type: "leave" | "advance" | "overtime") => void;
  onAttendanceAction?: () => void;
  attendanceLabel?: string;
  checkedIn?: boolean;
}

type Sheet = "requests" | "more" | null;

const itemClass = (active: boolean) =>
  `mx-auto flex h-12 w-12 items-center justify-center rounded-full transition ${
    active ? "bg-primary text-white shadow-pill" : "text-muted-foreground"
  }`;

const tileClass =
  "flex flex-col items-center gap-2 rounded-[20px] bg-secondary px-2 py-4 text-center text-caption font-semibold text-foreground transition active:scale-[0.98]";

const Tile = ({ icon: Icon }: { icon: typeof ProfileIcon }) => (
  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-foreground">
    <Icon className="h-5 w-5" />
  </span>
);

const Bottombar = ({ openModal, onAttendanceAction, attendanceLabel, checkedIn }: BottombarProps) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { signOut } = useSignOut();
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [sheet, setSheet] = useState<Sheet>(null);

  useEffect(() => setSheet(null), [pathname]);

  const toggle = (name: Sheet) => setSheet((open) => (open === name ? null : name));

  const requestsItem = NAV_ITEMS.find((item) => item.labelKey === "navigation.requests")!;

  const newRequests = [
    { type: "leave" as const, label: t("buttons.requestLeave"), icon: LeaveIcon },
    { type: "overtime" as const, label: t("buttons.requestOvertime"), icon: OvertimeIcon },
    { type: "advance" as const, label: t("buttons.requestAdvance"), icon: AdvanceIcon },
  ];

  // the profile is opened from the person's own card at the top of the sheet
  const moreLinks = [
    { to: "/attendance", label: t("navigation.attendance"), icon: AttendanceIcon },
    { to: "/projects", label: t("navigation.projects"), icon: ProjectsIcon },
  ];

  const moreActive = [...moreLinks.map((link) => link.to), "/profile"].some((to) => pathname.startsWith(to));

  return (
    <div className="md:hidden">
      {sheet && (
        <>
          <div className="fixed inset-0 z-40 bg-[#020617]/30 backdrop-blur-[2px]" onClick={() => setSheet(null)} />

          <div className="fixed inset-x-3 bottom-28 z-50 rounded-[28px] bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.18)] animate-rise">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-section font-medium text-foreground">
                {t(sheet === "requests" ? "navigation.requests" : "navigation.more")}
              </p>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label={t("navigation.close")}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {sheet === "requests" ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {newRequests.map(({ type, label, icon }) => (
                    <button
                      key={type}
                      type="button"
                      className={tileClass}
                      onClick={() => {
                        setSheet(null);
                        openModal(type);
                      }}
                    >
                      <Tile icon={icon} />
                      {label}
                    </button>
                  ))}
                </div>
                <Link
                  to={requestsItem.to}
                  onClick={() => setSheet(null)}
                  className="mt-3 flex h-12 items-center justify-center rounded-full bg-[#14161C] text-label font-semibold text-[#fff]"
                >
                  {t("navigation.myRequests")}
                </Link>
              </>
            ) : (
              <>
                {user && (
                  <Link to="/profile" onClick={() => setSheet(null)} className="mb-2 flex items-center gap-3 rounded-[20px] bg-secondary p-3 transition active:scale-[0.98]">
                    <PersonAvatar name={user.fullName} image={user.profileImage} className="h-12 w-12 ring-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-medium text-foreground">
                        <bdi>{user.fullName}</bdi>
                      </span>
                      <span className="block truncate text-caption text-muted-foreground">{user.position?.name ? <bdi>{user.position.name}</bdi> : t("navigation.myProfile")}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
                  </Link>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {moreLinks.map(({ to, label, icon }) => (
                    <Link key={to} to={to} onClick={() => setSheet(null)} className={tileClass}>
                      <Tile icon={icon} />
                      {label}
                    </Link>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <LanguageToggle className="h-12 justify-center rounded-full border-0 bg-secondary" />
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex h-12 items-center justify-center gap-2 rounded-full bg-destructive/15 text-label font-semibold text-destructive"
                  >
                    <SignOutIcon className="h-4 w-4" />
                    {t("navigation.signOut")}
                  </button>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <nav className="fixed inset-x-4 bottom-4 z-50 mx-auto grid max-w-sm grid-cols-5 items-center rounded-full border border-white/70 bg-white/75 px-2 py-2 shadow-[0_18px_44px_-14px_rgba(54,76,128,0.35)] backdrop-blur-xl">
        <Link to="/" aria-label={t("navigation.home")} className={itemClass(pathname === "/" && !sheet)}>
          <HomeIcon className="h-5 w-5" />
        </Link>

        <button
          type="button"
          onClick={() => toggle("requests")}
          aria-label={t("navigation.requests")}
          className={itemClass(sheet === "requests" || (!sheet && isPathActive(pathname, requestsItem)))}
        >
          <RequestsIcon className="h-5 w-5" />
        </button>

        {/* Check in / out, raised in the middle */}
        <button
          type="button"
          onClick={() => {
            setSheet(null);
            onAttendanceAction?.();
          }}
          aria-label={attendanceLabel || t("navigation.attendance")}
          className={`relative mx-auto -my-5 flex h-[68px] w-[68px] items-center justify-center rounded-full border-4 border-white text-white shadow-[0_14px_30px_-8px_rgba(54,76,128,0.6)] transition active:scale-95 ${
            checkedIn ? "bg-destructive" : "bg-[hsl(223_52%_42%)]"
          }`}
        >
          {!checkedIn && <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[hsl(223_52%_42%)]/40" />}
          <CheckInIcon className="h-8 w-8" />
        </button>

        <Link to="/tasks" aria-label={t("navigation.tasks")} className={itemClass(!sheet && pathname.startsWith("/tasks"))}>
          <TasksIcon className="h-5 w-5" />
        </Link>

        <button type="button" onClick={() => toggle("more")} aria-label={t("navigation.more")} className={itemClass(sheet === "more" || (!sheet && moreActive))}>
          <MoreIcon className="h-5 w-5" />
        </button>
      </nav>
    </div>
  );
};

export default Bottombar;
