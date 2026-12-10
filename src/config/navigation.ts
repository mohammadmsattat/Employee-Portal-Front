// The portal's main menu: the desktop top bar and the phone bottom bar read from here.
import { CalendarDays, CheckSquare, Clock3, FileText, FolderKanban, HandCoins, Home, Inbox } from "lucide-react";

/** The three request screens, grouped under "Requests". */
export const REQUEST_ITEMS = [
  { labelKey: "navigation.leave", to: "/leaves/Leaves", prefix: "/leaves", icon: CalendarDays },
  { labelKey: "navigation.overtime", to: "/overtime/my-overtime-requests", prefix: "/overtime", icon: FileText },
  { labelKey: "navigation.advance", to: "/advance/my-advance-requests", prefix: "/advance", icon: HandCoins },
];

export const NAV_ITEMS = [
  { labelKey: "navigation.home", to: "/", icon: Home },
  { labelKey: "navigation.attendance", to: "/attendance", icon: Clock3 },
  {
    labelKey: "navigation.requests",
    to: REQUEST_ITEMS[0].to,
    prefixes: REQUEST_ITEMS.map((item) => item.prefix),
    icon: Inbox,
  },
  { labelKey: "navigation.tasks", to: "/tasks", icon: CheckSquare },
  { labelKey: "navigation.projects", to: "/projects", icon: FolderKanban },
];

export const isPathActive = (pathname: string, item: { to: string; prefixes?: string[] }) =>
  item.to === "/"
    ? pathname === "/"
    : (item.prefixes ?? [item.to]).some((prefix) => pathname.startsWith(prefix));
