// Switches between the request screens, which share one "Requests" menu entry.
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { REQUEST_ITEMS } from "@/config/navigation";

export default function RequestsTabs() {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  if (!REQUEST_ITEMS.some((item) => pathname.startsWith(item.prefix))) return null;

  return (
    <nav className="px-2 sm:px-6 lg:px-8">
      <div className="grid grid-cols-3 gap-1 rounded-full border border-slate-200 bg-white p-1 sm:inline-grid">
        {REQUEST_ITEMS.map(({ labelKey, to, prefix, icon: Icon }) => {
          const active = pathname.startsWith(prefix);

          return (
            <Link
              key={to}
              to={to}
              className={`flex h-10 items-center justify-center gap-2 rounded-full px-3 text-label font-semibold transition sm:px-6 ${
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
