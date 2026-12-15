import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Plus } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ListMembersModal } from "@/components/Tasks/UpdatesModels/ManageListMembersModal";
import { useGetAssignableQuery } from "@/rtk/Tasks/tasksApi";
import { cn } from "@/lib/utils";

/** Who does the task. Only members of the list can be picked. */
const Assignees = ({
  listId,
  people = [],
  canEdit,
  onChange,
}: {
  listId: string;
  people: any[];
  canEdit: boolean;
  onChange: (ids: string[]) => unknown;
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const { data, refetch } = useGetAssignableQuery(listId, { skip: !listId || !canEdit });

  const selected = people.map((person) => person._id);
  // People assigned before they left the list stay visible so they can be removed
  const members: any[] = data?.data || [];
  const options = [...members, ...people.filter((p) => !members.some((m) => m._id === p._id))];

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {people.map((person) => (
        <span key={person._id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pe-2.5 ps-0.5">
          <PersonAvatar name={person.fullName} image={person.profileImage} className="h-6 w-6 text-caption" />
          <span className="text-xs font-medium text-slate-700">{person.fullName}</span>
        </span>
      ))}
      {!people.length && !canEdit && <span className="text-sm text-slate-400">—</span>}

      {canEdit && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={t("tasks.assignTo")}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-500 hover:border-primary hover:text-primary"
            >
              <Plus className="h-4 w-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="z-[70] max-h-72 w-64 overflow-y-auto rounded-2xl p-1.5">
            {options.map((person) => (
              <button
                key={person._id}
                type="button"
                onClick={() => toggle(person._id)}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-start hover:bg-slate-100"
              >
                <PersonAvatar name={person.fullName} image={person.profileImage} className="h-7 w-7 text-caption" />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{person.fullName}</span>
                <Check className={cn("h-4 w-4 text-primary", !selected.includes(person._id) && "invisible")} />
              </button>
            ))}
            {data?.canManage && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setManaging(true);
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-xl border-t border-slate-100 px-3 py-2 text-sm font-semibold text-primary hover:bg-blue-50"
              >
                <Plus className="h-4 w-4" />
                {t("tasks.addMember")}
              </button>
            )}
          </PopoverContent>
        </Popover>
      )}

      {managing && (
        <ListMembersModal
          isOpen
          onClose={() => {
            setManaging(false);
            refetch();
          }}
          list={data?.list}
          workspace={{ _id: data?.workspaceId }}
          folderId={data?.folderId}
        />
      )}
    </div>
  );
};

export default Assignees;
