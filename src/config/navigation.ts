// The portal's main menu: the desktop top bar and the phone bottom bar read from here.
import {
  AdvanceIcon,
  AttendanceIcon,
  HomeIcon,
  LeaveIcon,
  OvertimeIcon,
  ProjectsIcon,
  RequestsIcon,
  TasksIcon,
} from "@/components/icons";

/** The three request screens, grouped under "Requests". */
export const REQUEST_ITEMS = [
  { labelKey: "navigation.leave", to: "/leaves/Leaves", prefix: "/leaves", icon: LeaveIcon },
  { labelKey: "navigation.overtime", to: "/overtime/my-overtime-requests", prefix: "/overtime", icon: OvertimeIcon },
  { labelKey: "navigation.advance", to: "/advance/my-advance-requests", prefix: "/advance", icon: AdvanceIcon },
];

export const NAV_ITEMS = [
  { labelKey: "navigation.home", to: "/", icon: HomeIcon },
  { labelKey: "navigation.attendance", to: "/attendance", icon: AttendanceIcon },
  {
    labelKey: "navigation.requests",
    to: REQUEST_ITEMS[0].to,
    prefixes: REQUEST_ITEMS.map((item) => item.prefix),
    icon: RequestsIcon,
  },
  { labelKey: "navigation.tasks", to: "/tasks", icon: TasksIcon },
  { labelKey: "navigation.projects", to: "/projects", icon: ProjectsIcon },
];

export const isPathActive = (pathname: string, item: { to: string; prefixes?: string[] }) =>
  item.to === "/"
    ? pathname === "/"
    : (item.prefixes ?? [item.to]).some((prefix) => pathname.startsWith(prefix));
