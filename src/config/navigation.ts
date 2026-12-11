// The portal's main menu: the desktop top bar and the phone bottom bar read from here.
import {
  AttendanceIcon,
  HomeIcon,
  ProjectsIcon,
  RequestsIcon,
  TasksIcon,
} from "@/components/icons";

export const NAV_ITEMS = [
  { labelKey: "navigation.home", to: "/", icon: HomeIcon },
  { labelKey: "navigation.attendance", to: "/attendance", icon: AttendanceIcon },
  { labelKey: "navigation.requests", to: "/requests", icon: RequestsIcon },
  { labelKey: "navigation.tasks", to: "/tasks", icon: TasksIcon },
  { labelKey: "navigation.projects", to: "/projects", icon: ProjectsIcon },
];

export const isPathActive = (pathname: string, item: { to: string; prefixes?: string[] }) =>
  item.to === "/"
    ? pathname === "/"
    : (item.prefixes ?? [item.to]).some((prefix) => pathname.startsWith(prefix));
