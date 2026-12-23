import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  CheckSquare,
  Eye,
  ListTodo,
  MoreHorizontal,
  Paperclip,
  Plus,
  Trash2,
} from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { countDone, isOverdue, type TaskViewProps } from "./taskMeta";

export const People = ({ people = [], max = 3 }: { people?: any[]; max?: number }) => (
  <div className="flex items-center">
    <div className="flex -space-x-2 rtl:space-x-reverse">
      {people.slice(0, max).map((person) => (
        <span key={person._id} title={person.fullName}>
          <PersonAvatar
            name={person.fullName}
            image={person.profileImage}
            className="h-7 w-7 border-2 border-white text-caption"
          />
        </span>
      ))}
    </div>
    {people.length > max && (
      <span className="ms-1 text-xs font-semibold text-slate-500">
        +{people.length - max}
      </span>
    )}
  </div>
);

export const DueDate = ({ task }: { task: any }) => {
  const { t } = useTranslation();
  if (!task.dueDate) return <span className="text-xs text-slate-400">—</span>;
  const late = isOverdue(task);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap text-xs",
        late ? "font-semibold text-red-600" : "text-slate-600",
      )}
    >
      <CalendarDays className="h-3.5 w-3.5" />
      {formatDate(task.dueDate)}
      {late && (
        <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-caption">
          {t("tasks.overdue")}
        </span>
      )}
    </span>
  );
};

export const Counts = ({ task }: { task: any }) => {
  const items = [
    [ListTodo, task.subTasks?.length, `${countDone(task.subTasks, (s) => s.status === "done")}/${task.subTasks?.length}`],
    [CheckSquare, task.checklist?.length, `${countDone(task.checklist, (c) => c.isDone)}/${task.checklist?.length}`],
    [Paperclip, task.attachments?.length, task.attachments?.length],
  ] as const;

  return (
    <span className="inline-flex items-center gap-2 text-xs text-slate-500">
      {items.map(([Icon, count, label], index) =>
        count ? (
          <span key={index} className="inline-flex items-center gap-1">
            <Icon className="h-3.5 w-3.5" />
            {label}
          </span>
        ) : null,
      )}
    </span>
  );
};

export const Place = ({ task }: { task: any }) => {
  const { t } = useTranslation();

  return task.context ? (
    <p className="truncate text-xs text-slate-400 max-md:mt-1.5 max-md:inline-block max-md:max-w-full max-md:rounded-full max-md:bg-secondary max-md:px-2.5 max-md:py-0.5 max-md:text-caption max-md:text-foreground">
      {task.context.folderName} · {task.context.listName}
      {task.projectLock && ` · ${t(`projectLock.tag.${task.projectLock.status}`)}`}
    </p>
  ) : null;
};

export const TaskMenu = ({ task, ...props }: { task: any } & TaskViewProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const perms = props.permsFor(task);

  const items = [
    { key: "open", icon: Eye, show: true, run: () => props.onOpen(task) },
    { key: "addSubtask", icon: Plus, show: perms.canCreateTask, run: () => props.onAddSubTask(task) },
    {
      key: task.isArchived ? "unarchive" : "archive",
      icon: task.isArchived ? ArchiveRestore : Archive,
      // Only finished tasks can be archived
      show: perms.canUpdateTask && (task.isArchived || ["done", "cancelled"].includes(task.status)),
      run: () => (task.isArchived ? props.onUnarchive(task) : props.onArchive(task)),
    },
    { key: "delete", icon: Trash2, show: perms.canDeleteTask, run: () => props.onDelete(task), danger: true },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          aria-label={t("tasks.actions")}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 rounded-2xl p-1.5" onClick={(event) => event.stopPropagation()}>
        {items
          .filter((item) => item.show)
          .map(({ key, icon: Icon, run, danger }: any) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setOpen(false);
                run();
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-slate-100",
                danger ? "text-red-600" : "text-slate-700",
              )}
            >
              <Icon className="h-4 w-4" />
              {t(`tasks.${key}`)}
            </button>
          ))}
      </PopoverContent>
    </Popover>
  );
};
