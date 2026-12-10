// Shell of the sign-in and password screens: form on one side, HR showcase on the other.
import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";
import HrShowcase, { PhoneShowcase } from "./HrShowcase";

const LanguageToggle = () => {
  const { i18n } = useTranslation();
  const arabic = i18n.language === "ar";

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(arabic ? "en" : "ar")}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-input px-4 text-label font-semibold text-foreground transition hover:bg-muted"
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
  /** Phones: show the sample cards above the form (sign-in only). */
  showCards?: boolean;
};

export default function AuthLayout({ title, subtitle, children, showCards }: AuthLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-card lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-4 lg:p-4">
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between px-5 pt-4 lg:px-8">
          <div className="flex items-center gap-2.5 rounded-full border border-input bg-white py-1.5 pe-4 ps-1.5">
            <img src="/logo.png" alt="" className="h-8 w-8 rounded-full object-contain" />
            <span className="text-label font-bold text-foreground">SmartHR</span>
          </div>
          <LanguageToggle />
        </header>

        <PhoneShowcase compact={!showCards} />

        <main className="flex flex-1 flex-col items-center px-5 py-6 lg:justify-center lg:px-8 lg:py-8">
          <div className="w-full max-w-sm">
            <h1 className="text-title font-bold tracking-tight text-foreground lg:text-display">{title}</h1>
            {subtitle && <p className="mt-2 text-body text-muted-foreground">{subtitle}</p>}
            <div className="mt-6 lg:mt-8">{children}</div>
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
