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
} from "@/components/icons";
import LanguageToggle from "@/components/LanguageToggle";
import { isPathActive, NAV_ITEMS } from "@/config/navigation";
import { useSignOut } from "@/hooks/Auth/useSignOut";

interface BottombarProps {
  openModal: (type: "leave" | "advance" | "overtime") => void;
  onAttendanceAction?: () => void;
  attendanceLabel?: string;
}

type Sheet = "requests" | "more" | null;

const itemClass = (active: boolean) =>
  `flex h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl text-caption font-semibold transition ${
    active ? "text-primary" : "text-muted-foreground"
  }`;

const tileClass =
  "flex flex-col items-center gap-2 rounded-2xl border border-slate-200 px-2 py-4 text-center text-caption font-semibold text-foreground transition active:scale-[0.98]";

const Tile = ({ icon: Icon }: { icon: typeof ProfileIcon }) => (
  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary">
    <Icon className="h-5 w-5" />
  </span>
);

const Bottombar = ({ openModal, onAttendanceAction, attendanceLabel }: BottombarProps) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { signOut } = useSignOut();
  const [sheet, setSheet] = useState<Sheet>(null);

  useEffect(() => setSheet(null), [pathname]);

  const toggle = (name: Sheet) => setSheet((open) => (open === name ? null : name));

  const requestsItem = NAV_ITEMS.find((item) => item.labelKey === "navigation.requests")!;

  const newRequests = [
    { type: "leave" as const, label: t("buttons.requestLeave"), icon: LeaveIcon },
    { type: "overtime" as const, label: t("buttons.requestOvertime"), icon: OvertimeIcon },
    { type: "advance" as const, label: t("buttons.requestAdvance"), icon: AdvanceIcon },
  ];

  const moreLinks = [
    { to: "/attendance", label: t("navigation.attendance"), icon: AttendanceIcon },
    { to: "/projects", label: t("navigation.projects"), icon: ProjectsIcon },
    { to: "/profile", label: t("navigation.myProfile"), icon: ProfileIcon },
  ];

  const moreActive = moreLinks.some((link) => pathname.startsWith(link.to));

  return (
    <div className="md:hidden">
      {sheet && (
        <>
          <div className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[2px]" onClick={() => setSheet(null)} />

          <div className="fixed inset-x-3 bottom-28 z-50 rounded-3xl bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.18)]">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-section font-bold text-foreground">
                {t(sheet === "requests" ? "navigation.requests" : "navigation.more")}
              </p>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label={t("navigation.close")}
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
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
                  className="mt-3 flex h-12 items-center justify-center rounded-2xl bg-secondary text-label font-semibold text-primary"
                >
                  {t("navigation.myRequests")}
                </Link>
              </>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {moreLinks.map(({ to, label, icon }) => (
                    <Link key={to} to={to} onClick={() => setSheet(null)} className={tileClass}>
                      <Tile icon={icon} />
                      {label}
                    </Link>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <LanguageToggle className="h-12 justify-center rounded-2xl" />
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-red-50 text-label font-semibold text-destructive"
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

      <nav className="fixed inset-x-3 bottom-3 z-50 mx-auto grid max-w-md grid-cols-5 items-center rounded-3xl border border-slate-200 bg-white/95 px-1 py-1.5 shadow-[0_14px_40px_rgba(15,23,42,0.16)] backdrop-blur-xl">
        <Link to="/" className={itemClass(pathname === "/" && !sheet)}>
          <HomeIcon className="h-5 w-5" />
          <span className="max-w-full truncate">{t("navigation.home")}</span>
        </Link>

        <button
          type="button"
          onClick={() => toggle("requests")}
          className={itemClass(sheet === "requests" || (!sheet && isPathActive(pathname, requestsItem)))}
        >
          <RequestsIcon className="h-5 w-5" />
          <span className="max-w-full truncate">{t("navigation.requests")}</span>
        </button>

        {/* Check in / out, raised in the middle */}
        <button
          type="button"
          onClick={() => {
            setSheet(null);
            onAttendanceAction?.();
          }}
          className="-mt-8 flex flex-col items-center gap-1 text-caption font-semibold text-primary"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-primary text-white shadow-[0_10px_24px_rgba(10,102,232,0.4)]">
            <CheckInIcon className="h-7 w-7" />
          </span>
          <span className="max-w-full truncate">{attendanceLabel || t("navigation.attendance")}</span>
        </button>

        <Link to="/tasks" className={itemClass(!sheet && pathname.startsWith("/tasks"))}>
          <TasksIcon className="h-5 w-5" />
          <span className="max-w-full truncate">{t("navigation.tasks")}</span>
        </Link>

        <button type="button" onClick={() => toggle("more")} className={itemClass(sheet === "more" || (!sheet && moreActive))}>
          <MoreIcon className="h-5 w-5" />
          <span className="max-w-full truncate">{t("navigation.more")}</span>
        </button>
      </nav>
    </div>
  );
};

export default Bottombar;
