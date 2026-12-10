import { LanguageIcon } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export default function LanguageToggle({ className, labelClassName }: { className?: string; labelClassName?: string }) {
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
      <LanguageIcon className="h-4 w-4" />
      <span className={labelClassName}>{arabic ? "English" : "العربية"}</span>
    </button>
  );
}
