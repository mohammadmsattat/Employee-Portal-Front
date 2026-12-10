// Shell of the sign-in and password screens: form on one side, HR showcase on the other.
import { useTranslation } from "react-i18next";
import { CalendarDays, Fingerprint, Globe, ListChecks } from "lucide-react";
import HrShowcase from "./HrShowcase";

// What the portal is for, on phones where the large showcase is hidden
const FEATURES = [
  { labelKey: "navigation.attendance", icon: Fingerprint },
  { labelKey: "navigation.leave", icon: CalendarDays },
  { labelKey: "navigation.tasks", icon: ListChecks },
];

const LanguageToggle = () => {
  const { i18n } = useTranslation();
  const arabic = i18n.language === "ar";

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(arabic ? "en" : "ar")}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-white/30 px-4 text-label font-semibold text-white transition hover:bg-white/10 lg:border-input lg:text-foreground lg:hover:bg-muted"
    >
      <Globe className="h-4 w-4" />
      {arabic ? "English" : "العربية"}
    </button>
  );
};

type AuthLayoutProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-card lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-4 lg:p-4">
      <div className="flex flex-1 flex-col">
        {/* Brand bar: a blue band on phones */}
        <div className="bg-gradient-to-br from-primary to-portal-hover pb-12 lg:bg-none lg:pb-0">
        <header className="flex items-center justify-between px-5 pt-5 lg:px-8 lg:pt-4">
          <div className="flex items-center gap-2.5 rounded-full bg-white py-1.5 pe-4 ps-1.5 lg:border lg:border-input">
            <img src="/logo.png" alt="" className="h-8 w-8 rounded-full object-contain" />
            <span className="text-label font-bold text-foreground">SmartHR</span>
          </div>
          <LanguageToggle />
        </header>

        {/* Hidden on short screens so the form stays in view */}
        <ul className="grid grid-cols-3 gap-2 px-5 pt-5 lg:hidden [@media(max-height:700px)]:hidden">
          {FEATURES.map(({ labelKey, icon: Icon }) => (
            <li key={labelKey} className="flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-white/10 py-3 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-caption font-semibold">{t(labelKey)}</span>
            </li>
          ))}
        </ul>
        </div>

        {/* On phones this is a sheet over the band */}
        <main className="relative -mt-6 flex flex-1 flex-col items-center rounded-t-[28px] bg-card px-5 py-8 lg:mt-0 lg:justify-center lg:rounded-none lg:px-8">
          <div className="w-full max-w-sm">
            <h1 className="text-title font-bold tracking-tight text-foreground lg:text-display">{title}</h1>
            {subtitle && <p className="mt-2 text-body text-muted-foreground">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </main>

        <footer className="px-5 pb-5 text-center text-caption text-muted-foreground lg:px-8 lg:pb-2 lg:text-start">
          {t("auth.help")}
        </footer>
      </div>

      <HrShowcase />
    </div>
  );
}
