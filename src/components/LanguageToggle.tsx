import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export default function LanguageToggle({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const arabic = i18n.language === "ar";

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(arabic ? "en" : "ar")}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full border border-input px-4 text-label font-semibold text-foreground transition hover:bg-muted",
        className,
      )}
    >
      <Globe className="h-4 w-4" />
      {arabic ? "English" : "العربية"}
    </button>
  );
}
