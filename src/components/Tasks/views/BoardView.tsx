import { useEffect, useRef, useState, type UIEvent } from "react";
import { useTranslation } from "react-i18next";
import StatusDropdown from "@/components/Tasks/StatusDropdown";
import { PriorityBadge } from "@/components/Tasks/TaskBadges";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import { Counts, DueDate, People, Place, TaskMenu } from "./parts";
import { BOARD_STATUSES, STATUS_DOT, type TaskViewProps } from "./taskMeta";

/** One column per status. Drag a card to change its status; on touch screens use the status pill. */
const BoardView = ({ showCancelled, ...props }: TaskViewProps & { showCancelled: boolean }) => {
  const { t } = useTranslation();
  const [dragged, setDragged] = useState<any>(null);
  const [over, setOver] = useState<string | null>(null);
  // dragging cards is for a mouse; on a phone the board only moves left and right
  const canDrag = useMediaQuery("(min-width: 1024px)");
  const [current, setCurrent] = useState(0);
  const columns = showCancelled ? [...BOARD_STATUSES, "cancelled"] : BOARD_STATUSES;

  // The left/right scroll bar sits above the columns, so it is reachable without scrolling down
  const bar = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState({ content: 0, visible: 0 });

  useEffect(() => {
    const element = board.current;
    const measure = () => setWidth({ content: element.scrollWidth, visible: element.clientWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [columns.length]);

  const follow = (other: HTMLDivElement | null) => (event: UIEvent<HTMLDivElement>) => {
    const left = event.currentTarget.scrollLeft;
    const first = event.currentTarget.firstElementChild as HTMLElement | null;
    if (first && event.currentTarget === board.current) {
      const step = first.offsetWidth + 12;
      setCurrent(Math.max(0, Math.min(columns.length - 1, Math.round(Math.abs(left) / step))));
    }
    if (other && Math.abs(other.scrollLeft - left) > 1) other.scrollLeft = left;
  };

  const drop = (status: string) => {
    setOver(null);
    if (dragged && dragged.status !== status) props.onStatus(dragged, status);
    setDragged(null);
  };

  return (
    <div>
      <div
        ref={bar}
        onScroll={(event) => follow(board.current)(event)}
        aria-hidden
        className={cn(
          "mb-2 max-md:hidden overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar]:h-2.5",
          width.content <= width.visible && "hidden",
        )}
      >
        <div className="h-px" style={{ width: width.content }} />
      </div>
      <div
        ref={board}
        onScroll={(event) => follow(bar.current)(event)}
        className="flex snap-x gap-3 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none] max-md:snap-mandatory [&::-webkit-scrollbar]:hidden"
      >
      {columns.map((status) => {
        const tasks = props.tasks.filter((task) => task.status === status);

        return (
          <section
            key={status}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(status);
            }}
            onDrop={() => drop(status)}
            className={cn(
              "flex max-h-[70vh] w-[82vw] max-w-[300px] shrink-0 snap-start max-md:max-h-[calc(100dvh-22rem)] max-md:min-h-[12rem] max-md:w-full max-md:max-w-none flex-col gap-2 rounded-[28px] bg-white/45 p-2.5 ring-1 ring-white/70 backdrop-blur-xl sm:w-72",
              over === status && dragged && "ring-2 ring-primary",
            )}
          >
            <header className="flex items-center gap-2 px-2 py-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-full", STATUS_DOT[status])} />
              <h2 className="text-label font-semibold text-slate-800">{t(`tasks.statuses.${status}`)}</h2>
              <span className="ms-auto rounded-full bg-white px-2 text-xs font-semibold text-slate-500">
                {tasks.length}
              </span>
            </header>

            <div className="stagger min-h-0 space-y-2 overflow-y-auto p-0.5">
            {tasks.map((task) => {
              const locked = !props.permsFor(task).canUpdateTask || task.isArchived;

              return (
                <article
                  key={task._id}
                  draggable={!locked && canDrag && props.permsFor(task).canWork !== false && !task.stageWaiting}
                  onDragStart={() => setDragged(task)}
                  onDragEnd={() => {
                    setDragged(null);
                    setOver(null);
                  }}
                  onClick={() => props.onOpen(task)}
                  className={cn(
                    "lift animate-rise cursor-pointer space-y-2 rounded-[22px] bg-white p-3.5",
                    props.highlightedTaskId === task._id && "ring-2 ring-primary",
                    task.isArchived && "opacity-70",
                    task.projectLock && "opacity-60 grayscale",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PriorityBadge priority={task.priority} />
                      {task.isArchived && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-caption font-semibold text-amber-700">
                          {t("tasks.archived")}
                        </span>
                      )}
                    </div>
                    <TaskMenu {...props} task={task} />
                  </div>
                  <h3 className="text-body font-semibold leading-snug text-slate-800">{task.title}</h3>
                  {props.showPlace && <Place task={task} />}
                  <DueDate task={task} />
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <People people={task.assignedTo} />
                    <Counts task={task} />
                  </div>
                  <div className="lg:hidden" onClick={(event) => event.stopPropagation()}>
                    <StatusDropdown
                      status={task.status}
                      disabled={locked || props.permsFor(task).canWork === false || task.stageWaiting}
                      onChange={(next) => props.onStatus(task, next)}
                    />
                  </div>
                </article>
              );
            })}
            </div>
          </section>
        );
      })}
      </div>

      {columns.length > 1 && (
        <div className="flex justify-center gap-1.5 pt-1 md:hidden" aria-hidden>
          {columns.map((status, index) => (
            <span key={status} className={cn("h-1.5 rounded-full transition-all", index === current ? "w-5 bg-primary" : "w-1.5 bg-slate-300")} />
          ))}
        </div>
      )}
    </div>
  );
};

export default BoardView;
