// A stack of cards, one per thing that needs attention.
// Drag the front card sideways (mouse or finger) and it goes to the back; the next one comes forward.
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TasksIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useFitCount } from "@/hooks/useFitCount";
import { useIsPhone } from "./HomeCard";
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

// one colour per card, all from the portal palette (see .deck-tone-* in index.css)
// full class names written out, so the build keeps them
const TONES: Record<string, string> = { overdue: "deck-tone-0", dueSoon: "deck-tone-1", approvals: "deck-tone-2", noDate: "deck-tone-3" };

const FAR = 90; // how far to drag before the card goes to the back

export default function TaskDeck({ tasks, approvals, approvalsCount, className }: Props) {
  const { t, i18n } = useTranslation();
  const phone = useIsPhone();
  const [index, setIndex] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; moved: boolean; blockClick: boolean }>({ x: 0, moved: false, blockClick: false });
  const pressed = useRef(false);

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
  const n = cards.length;
  const current = Math.min(index, n - 1);
  const go = (step: number) => setIndex((current + step + n) % n);

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pressed.current = true;
    drag.current = { x: e.clientX, moved: false, blockClick: false };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pressed.current) return;
    const delta = e.clientX - drag.current.x;
    if (!drag.current.moved) {
      if (Math.abs(delta) < 8) return;
      drag.current.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDragging(true);
    }
    setDx(delta);
  };
  const onUp = () => {
    if (!pressed.current) return;
    pressed.current = false;
    if (drag.current.moved) {
      drag.current.blockClick = true; // the click that follows a drag must not open a task
      window.setTimeout(() => (drag.current.blockClick = false), 60);
      if (Math.abs(dx) > FAR) go(dx < 0 ? 1 : -1);
    }
    setDx(0);
    setDragging(false);
  };

  return (
    <div className={cn("relative flex min-w-0 flex-col overflow-x-clip pt-7 xl:h-0 xl:min-h-0 xl:overflow-visible max-md:pt-0", className)}>
      {/* every card sits in the same place; the position decides how it shows */}
      <div className="grid min-h-[200px] flex-1 md:min-h-[320px] grid-rows-[minmax(0,1fr)] xl:absolute xl:inset-x-0 xl:top-7 xl:h-[22.5rem] xl:min-h-0">
        {cards.map((card, i) => {
          const pos = (i - current + n) % n; // 0 = front
          const front = pos === 0;
          const count = card.key === "approvals" ? approvalsCount : card.tasks.length;
          const seen = Math.min(pos, 3);

          return (
            <section
              key={card.key}
              aria-hidden={!front}
              {...(front ? {} : ({ inert: "" } as object))}
              onPointerDown={front ? onDown : undefined}
              onPointerMove={front ? onMove : undefined}
              onPointerUp={front ? onUp : undefined}
              onPointerCancel={front ? onUp : undefined}
              onClickCapture={(e) => {
                if (drag.current.blockClick) e.preventDefault();
              }}
              style={{
                gridArea: "1 / 1",
                zIndex: n - pos,
                transformOrigin: "50% 0",
                transform: front
                  ? `translateX(${dx}px) rotate(${dx / 40}deg)`
                  : `translateY(${-14 * seen}px) scale(${1 - 0.06 * seen})`,
                opacity: front ? 1 : phone ? 0 : seen === 1 ? 0.7 : seen === 2 ? 0.4 : 0,
                transition: dragging && front ? "none" : "transform 600ms var(--press), opacity 400ms var(--ease)",
              }}
              className={cn(
                "flex min-h-[320px] touch-pan-y select-none flex-col rounded-[28px] p-5 text-white xl:min-h-0 sm:p-6 max-md:min-h-[300px] max-md:surface max-md:!bg-white max-md:![background-image:none] max-md:text-foreground",
                TONES[card.key] ?? "deck-tone-0",
                front && "cursor-grab active:cursor-grabbing",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-section font-semibold">{t(`home.deck.${card.key}`)}</h2>
                <span className={cn("text-[40px] font-light leading-none", card.key === "overdue" && count > 0 && "max-md:text-destructive")}>{count}</span>
              </div>

              <DeckList card={card} approvals={approvals} approvalsCount={approvalsCount} />

              <div className="mt-4 flex justify-center gap-2">
                {cards.map((item, k) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setIndex(k)}
                    aria-label={t(`home.deck.${item.key}`)}
                    className={`h-2.5 rounded-full transition-all ${k === current ? "w-8 bg-[#fff] max-md:bg-primary" : "w-2.5 bg-[#fff]/40 max-md:bg-primary/20"}`}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

type Card = { key: string; tasks: MyTask[] };

// The rows of one card: as many as fit, then a "+N more" link. No scrollbar.
function DeckList({ card, approvals, approvalsCount }: { card: Card; approvals: HomeRequest[]; approvalsCount: number }) {
  const { t, i18n } = useTranslation();
  const isApprovals = card.key === "approvals";
  const total = isApprovals ? approvals.length : card.tasks.length;
  const { ref, shown } = useFitCount(total, isApprovals ? 76 : 64, 44);
  const hidden = isApprovals ? Math.max(approvalsCount, total) - shown : total - shown;

  return (
    <div ref={ref} className="mt-3 min-h-0 flex-1 overflow-hidden">
      {isApprovals ? (
        <div className="text-foreground max-md:[&_a]:bg-secondary">
          <RequestRows requests={approvals.slice(0, shown)} approvals />
        </div>
      ) : !card.tasks.length ? (
        <p className="py-10 text-center text-label text-white/80 max-md:text-muted-foreground">{t("home.nothingHere")}</p>
      ) : (
        <ul className="space-y-1">
          {card.tasks.slice(0, shown).map((task) => (
            <li key={task._id}>
              <Link to="/tasks" draggable={false} className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/10 max-md:hover:bg-secondary">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff] text-[#111] max-md:bg-secondary max-md:text-primary">
                  <TasksIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-label font-semibold">{task.title}</span>
                  <span className="block truncate text-caption text-white/70 max-md:text-muted-foreground">
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString(i18n.language, { day: "numeric", month: "short" }) : t("home.noDueDate")}
                    {task.workspace?.name ? ` · ${task.workspace.name}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <Link
          to={isApprovals ? "/requests" : "/tasks"}
          draggable={false}
          className="mt-2 flex h-10 items-center justify-center rounded-full bg-white/15 text-label font-semibold transition hover:bg-white/25 max-md:bg-secondary"
        >
          {t("home.more", { count: hidden })}
        </Link>
      )}
    </div>
  );
}
