import { useTranslation } from "react-i18next";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

/** One round button: moon in light mode, sun in dark mode. */
const ThemeToggle = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const { isDark, toggle } = useTheme();
  const label = isDark ? t("theme.light") : t("theme.dark");

  return (
    <button type="button" onClick={toggle} title={label} aria-label={label} className={cn("icon-btn", className)}>
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
};

export default ThemeToggle;
