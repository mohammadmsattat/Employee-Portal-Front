// The portal's main menu, used by the desktop header and the phone side menu.
import { CalendarDays, Clock3, FileText, FolderKanban, HandCoins, Home, User } from "lucide-react";

export const NAV_ITEMS = [
  { labelKey: "navigation.home", to: "/", icon: Home },
  { labelKey: "navigation.attendance", to: "/attendance", icon: Clock3 },
  { labelKey: "navigation.leave", to: "/leaves/Leaves", icon: CalendarDays },
  { labelKey: "navigation.overtime", to: "/overtime/my-overtime-requests", icon: FileText },
  { labelKey: "navigation.advance", to: "/advance/my-advance-requests", icon: HandCoins },
  { labelKey: "navigation.tasks", to: "/tasks", icon: User },
  { labelKey: "navigation.projects", to: "/projects", icon: FolderKanban },
];
