import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { History, MessageSquare, Send } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import MentionInput from "@/components/Tasks/DetailsModels/MentionInput";
import { useCreateCommentMutation, useGetCommentsQuery } from "@/rtk/Tasks/commentsApi";
import { useGetTaskActivityQuery } from "@/rtk/Tasks/activityLogApi";
import { formatDateTime } from "@/lib/format";
import { Section } from "./Section";

const toList = (data: any): any[] => (Array.isArray(data) ? data : data?.data || []);

/** Comments, with the change history on request. */
const ActivitySection = ({
  listId,
  taskId,
  subTaskId,
  people,
  version,
  readOnly,
  run,
}: {
  listId: string;
  taskId: string;
  subTaskId?: string;
  people: any[];
  /** Changes when the task changes, so the history reloads. */
  version?: string;
  readOnly?: boolean;
  run: (request: () => Promise<unknown>) => Promise<boolean>;
}) => {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [history, setHistory] = useState(false);

  const comments = useGetCommentsQuery(subTaskId ? { subTaskId } : { taskId }, { refetchOnMountOrArgChange: true });
  const logs = useGetTaskActivityQuery(
    { listId, taskId },
    { skip: !history || !listId, refetchOnMountOrArgChange: true },
  );
  const [createComment] = useCreateCommentMutation();

  const items = useMemo(() => {
    const all = [
      ...toList(comments.data).map((c) => ({ ...c, person: c.createdBy, body: c.content, log: false })),
      ...(history ? toList(logs.data).map((l) => ({ ...l, person: l.actor, body: l.message, log: true })) : []),
    ];
    return all.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
  }, [comments.data, logs.data, history, version]);

  const send = async (value: string, mentions: string[] = []) => {
    const content = value?.trim();
    if (!content) return;
    const ok = await run(() =>
      createComment({ content, task: taskId, subTask: subTaskId, mentions }).unwrap(),
    );
    if (ok) setText("");
  };

  return (
    <Section
      icon={MessageSquare}
      title={t("tasks.comments")}
      aside={
        <button type="button" onClick={() => setHistory((v) => !v)} className="inline-flex items-center gap-1 text-primary">
          <History className="h-3.5 w-3.5" />
          {history ? t("tasks.hideHistory") : t("tasks.showHistory")}
        </button>
      }
    >
      <div className="space-y-3">
        {items.map((item) =>
          item.log ? (
            <p key={item._id} className="text-xs text-slate-400">
              {item.body} · {formatDateTime(item.createdAt)}
            </p>
          ) : (
            <div key={item._id} className="flex items-start gap-2">
              <PersonAvatar name={item.person?.fullName} image={item.person?.profileImage} className="h-8 w-8 text-caption" />
              <div className="min-w-0 flex-1 rounded-2xl bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-700">{item.person?.fullName}</span> ·{" "}
                  {formatDateTime(item.createdAt)}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{item.body}</p>
              </div>
            </div>
          ),
        )}
        {!comments.isFetching && !items.length && <p className="text-sm text-slate-400">{t("tasks.noComments")}</p>}
      </div>

      <div className={readOnly ? "hidden" : "mt-3 flex items-end gap-2"}>
        <MentionInput value={text} onChange={setText} onSend={send} assignedTo={people} placeholder={t("tasks.writeComment")} />
        <button
          type="button"
          disabled={!text.trim()}
          onClick={() => send(text)}
          aria-label={t("tasks.send")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white disabled:opacity-40"
        >
          <Send className="h-4 w-4 rtl:-scale-x-100" />
        </button>
      </div>
    </Section>
  );
};

export default ActivitySection;
