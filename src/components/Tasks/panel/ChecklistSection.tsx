import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, CheckSquare, Trash2 } from "@/components/icons";
import {
  useAddChecklistItemMutation,
  useDeleteChecklistItemMutation,
  useToggleChecklistItemMutation,
} from "@/rtk/Tasks/tasksApi";
import {
  useAddSubTaskChecklistItemMutation,
  useDeleteSubTaskChecklistItemMutation,
  useToggleSubTaskChecklistItemMutation,
} from "@/rtk/Tasks/subTasksApi";
import { cn } from "@/lib/utils";
import { Section, inputClass } from "./Section";

const ChecklistSection = ({
  items = [],
  listId,
  taskId,
  subTaskId,
  canEdit,
  run,
}: {
  items: any[];
  listId: string;
  taskId: string;
  subTaskId?: string;
  canEdit: boolean;
  run: (request: () => Promise<unknown>) => Promise<boolean>;
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [addTask] = useAddChecklistItemMutation();
  const [toggleTask] = useToggleChecklistItemMutation();
  const [removeTask] = useDeleteChecklistItemMutation();
  const [addSub] = useAddSubTaskChecklistItemMutation();
  const [toggleSub] = useToggleSubTaskChecklistItemMutation();
  const [removeSub] = useDeleteSubTaskChecklistItemMutation();

  const done = items.filter((item) => item.isDone).length;

  const add = async () => {
    const value = title.trim();
    if (!value) return;
    const ok = await run(() =>
      subTaskId
        ? addSub({ taskId, subTaskId, data: { title: value } }).unwrap()
        : addTask({ listId, taskId, data: { title: value } }).unwrap(),
    );
    if (ok) setTitle("");
  };

  const toggle = (itemId: string) =>
    run(() =>
      subTaskId
        ? toggleSub({ taskId, subTaskId, itemId }).unwrap()
        : toggleTask({ listId, taskId, itemId }).unwrap(),
    );

  const remove = (itemId: string) =>
    run(() =>
      subTaskId
        ? removeSub({ taskId, subTaskId, itemId }).unwrap()
        : removeTask({ listId, taskId, itemId }).unwrap(),
    );

  return (
    <Section icon={CheckSquare} title={t("tasks.checklist")} aside={items.length ? `${done}/${items.length}` : null}>
      {items.length > 0 && (
        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-brand animate-bar ltr:origin-left rtl:origin-right" style={{ width: `${(done / items.length) * 100}%` }} />
        </div>
      )}

      {items.map((item) => (
        <div key={item._id} className="flex items-center gap-2 py-1">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle(item._id)}
            aria-pressed={item.isDone}
            aria-label={item.title}
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
              item.isDone ? "border-primary bg-primary text-white" : "border-slate-300 bg-white",
            )}
          >
            {item.isDone && <Check className="h-3.5 w-3.5" />}
          </button>
          <span className={cn("min-w-0 flex-1 text-sm", item.isDone ? "text-slate-400 line-through" : "text-slate-700")}>
            {item.title}
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={() => remove(item._id)}
              aria-label={t("tasks.delete")}
              className="rounded-lg p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ))}

      {canEdit && (
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && add()}
          placeholder={t("tasks.addItem")}
          className={cn(inputClass, "mt-2")}
        />
      )}
      {!canEdit && !items.length && <p className="text-sm text-slate-400">—</p>}
    </Section>
  );
};

export default ChecklistSection;
