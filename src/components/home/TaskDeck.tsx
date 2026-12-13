// A stack of cards, one per thing that needs attention. Swipe or use the tabs.
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TasksIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { addDays, dayKey } from "./dates";
import RequestRows from "./RequestRows";
import type { HomeRequest } from "@/hooks/home/useHome";
import type { MyTask } from "@/rtk/Tasks/globalDashboardApi";

type Props = {
  tasks: MyTask[];
  approvals: HomeRequest[];
  approvalsCount: number;
  className?: string;
};

export default function TaskDeck({ tasks, approvals, approvalsCount, className }: Props) {
  const { t, i18n } = useTranslation();
  const [index, setIndex] = useState(0);
  const swipeFrom = useRef<number | null>(null);

  const today = dayKey(new Date());
  const soon = dayKey(addDays(new Date(), 7));
  const due = (task: MyTask) => (task.dueDate ? dayKey(new Date(task.dueDate)) : "");

  const cards = [
    { key: "overdue", tasks: tasks.filter((task) => due(task) && due(task) < today) },
    { key: "dueSoon", tasks: tasks.filter((task) => due(task) >= today && due(task) <= soon) },
    // managers only
    ...(approvalsCount > 0 ? [{ key: "approvals", tasks: [] as MyTask[] }] : []),
    { key: "noDate", tasks: tasks.filter((task) => !task.dueDate) },
  ];

  const current = Math.min(index, cards.length - 1);
  const card = cards[current];
  const count = card.key === "approvals" ? approvalsCount : card.tasks.length;
  const go = (step: number) => setIndex((current + step + cards.length) % cards.length);

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      {/* the cards underneath */}
      <div aria-hidden className="mx-8 h-3 rounded-t-3xl bg-white/80" />
      <div aria-hidden className="mx-4 h-3 rounded-t-3xl bg-primary/30" />

      <section
        className="flex min-h-[360px] flex-1 touch-pan-y flex-col rounded-[28px] bg-gradient-to-br from-primary to-portal-hover p-5 text-white dark:from-[#2b2b30] dark:to-[#151517] dark:ring-1 dark:ring-white/10 sm:p-6"
        onTouchStart={(e) => (swipeFrom.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - (swipeFrom.current ?? 0);
          if (swipeFrom.current !== null && Math.abs(moved) > 50) go(moved < 0 ? 1 : -1);
          swipeFrom.current = null;
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-section font-semibold">{t(`home.deck.${card.key}`)}</h2>
          <span className="text-[40px] font-light leading-none">{count}</span>
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          {card.key === "approvals" ? (
            <div className="text-foreground">
              <RequestRows requests={approvals} approvals />
            </div>
          ) : !card.tasks.length ? (
            <p className="py-10 text-center text-label text-white/80">{t("home.nothingHere")}</p>
          ) : (
            <ul className="max-h-[340px] space-y-1 overflow-y-auto">
              {card.tasks.map((task) => (
                <li key={task._id}>
                  <Link to="/tasks" className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/10">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-primary">
                      <TasksIcon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-label font-semibold">{task.title}</span>
                      <span className="block truncate text-caption text-white/70">
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })
                          : t("home.noDueDate")}
                        {task.workspace?.name ? ` · ${task.workspace.name}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4 flex justify-center gap-2">
          {cards.map((item, i) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t(`home.deck.${item.key}`)}
              className={`h-2.5 rounded-full transition-all ${i === current ? "w-8 bg-white" : "w-2.5 bg-white/40"}`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
