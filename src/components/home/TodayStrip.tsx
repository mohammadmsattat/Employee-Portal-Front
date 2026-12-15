// Phone only: the three numbers that matter first. Each one opens the page behind it.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type Props = { tasksDue: number; pending: number; leaveLeft: number | string };

export default function TodayStrip({ tasksDue, pending, leaveLeft }: Props) {
  const { t } = useTranslation();

  const items = [
    { key: "tasksDue", to: "/tasks", value: tasksDue, color: tasksDue > 0 ? "text-destructive" : "text-foreground" },
    { key: "pending", to: "/requests", value: pending, color: pending > 0 ? "text-amber-600" : "text-foreground" },
    { key: "leaveLeft", to: "/requests?kind=leave", value: leaveLeft, color: "text-foreground" },
  ];

  return (
    <nav className="grid grid-cols-3 rounded-3xl bg-white/60 p-1 md:hidden" aria-label={t("home.strip.title")}>
      {items.map((item) => (
        <Link key={item.key} to={item.to} className="flex flex-col items-center rounded-[20px] py-2 transition hover:bg-white">
          <span className={cn("text-[20px] font-light leading-none", item.color)}>
            <bdi>{item.value}</bdi>
          </span>
          <span className="mt-1 text-caption text-muted-foreground">{t(`home.strip.${item.key}`)}</span>
        </Link>
      ))}
    </nav>
  );
}
