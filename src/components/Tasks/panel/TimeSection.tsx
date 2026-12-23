import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Clock3, Pause, Play, Plus, Save, Trash2 } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { usePersistentTaskTimer } from "@/hooks/Tasks/DetailsModels/TaskMenuActions/usePersistentTaskTimer";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import {
  useCreateTimeLogMutation,
  useDeleteTimeLogMutation,
  useGetEntityTimeQuery,
} from "@/rtk/Tasks/timeTrackingApi";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Section, inputClass } from "./Section";

export const formatSpent = (seconds = 0, t: (key: string) => string) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (!hours && !minutes) return `${seconds}${t("tasks.secondShort")}`;
  return [hours && `${hours}${t("tasks.hourShort")}`, minutes && `${minutes}${t("tasks.minuteShort")}`]
    .filter(Boolean)
    .join(" ");
};

const TimeSection = ({
  taskId,
  subTaskId,
  canEdit,
  run,
  noTimeReason,
}: {
  noTimeReason?: string;
  taskId: string;
  subTaskId?: string;
  canEdit: boolean;
  run: (request: () => Promise<unknown>) => Promise<boolean>;
}) => {
  const { t } = useTranslation();
  const { user } = useTopbar();
  const entityId = subTaskId || taskId;
  const target = subTaskId ? { subTask: subTaskId } : { task: taskId };

  const { data } = useGetEntityTimeQuery({ taskId, subTaskId }, { refetchOnMountOrArgChange: true });
  const [createLog, { isLoading: saving }] = useCreateTimeLogMutation();
  const [deleteLog] = useDeleteTimeLogMutation();
  const { isRunning, formattedTime, sessions, start, pause, deleteSession, formatDuration } =
    usePersistentTaskTimer(entityId);

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [manual, setManual] = useState<{ from: string; to: string; note: string } | null>(null);
  const [showAll, setShowAll] = useState(false);

  const summary = data?.data;
  const logs: any[] = summary?.logs || [];

  const spent = (seconds = 0) => formatSpent(seconds, t);

  const saveSession = async (session: any) => {
    const ok = await run(() =>
      createLog({
        ...target,
        from: session.from,
        to: session.to,
        note: notes[session.id]?.trim() || "",
        type: "tracked",
      }).unwrap(),
    );
    // The local copy is removed only after the server has it
    if (ok) deleteSession(session.id);
  };

  const manualValid = manual?.from && manual?.to && new Date(manual.to) > new Date(manual.from);

  const saveManual = async () => {
    const ok = await run(() =>
      createLog({
        ...target,
        from: new Date(manual.from).toISOString(),
        to: new Date(manual.to).toISOString(),
        note: manual.note.trim(),
        type: "manual",
      }).unwrap(),
    );
    if (ok) setManual(null);
  };

  const unsaved = (sessions || []).filter((session) => !session.saved);
  const round = "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold";

  return (
    <Section
      icon={Clock3}
      title={t("tasks.time")}
      aside={<span className="text-sm text-slate-900">{spent(summary?.totalSeconds)}</span>}
    >
      {summary?.people?.map((row) => (
        <div key={row.user?._id || "unknown"} className="flex items-center gap-2 py-1">
          <PersonAvatar name={row.user?.fullName} image={row.user?.profileImage} className="h-7 w-7 text-caption" />
          <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{row.user?.fullName}</span>
          <span className="text-sm font-semibold text-slate-800">{spent(row.seconds)}</span>
        </div>
      ))}
      {summary && !logs.length && <p className="text-sm text-slate-400">{t("tasks.noTime")}</p>}

      {noTimeReason && (
        <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600" dir="auto">
          {t("tasks.completion.noTimeSaved")}: {noTimeReason}
        </p>
      )}

      {canEdit && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={isRunning ? pause : start}
            className={cn(round, isRunning ? "bg-red-500 text-white" : "bg-primary text-white")}
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isRunning ? formattedTime : t("tasks.startTimer")}
          </button>
          <button
            type="button"
            onClick={() => setManual(manual ? null : { from: "", to: "", note: "" })}
            className={cn(round, "border border-slate-200 bg-white text-slate-700")}
          >
            <Plus className="h-4 w-4" />
            {t("tasks.addTime")}
          </button>
        </div>
      )}

      {canEdit &&
        unsaved.map((session) => (
          <div key={session.id} className="mt-2 rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-800">
                  {formatDuration(session.duration)} · {t("tasks.notSaved")}
                </p>
                <p className="text-xs text-slate-500">{formatDateTime(session.from)}</p>
              </div>
              <button type="button" disabled={saving} onClick={() => saveSession(session)} className={cn(round, "bg-primary text-white")}>
                <Save className="h-4 w-4" />
                {t("tasks.save")}
              </button>
              <button
                type="button"
                onClick={() => deleteSession(session.id)}
                aria-label={t("tasks.delete")}
                className="rounded-lg p-2 text-red-500 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <input
              value={notes[session.id] || ""}
              onChange={(event) => setNotes((all) => ({ ...all, [session.id]: event.target.value }))}
              placeholder={t("tasks.note")}
              className={cn(inputClass, "mt-2")}
            />
          </div>
        ))}

      {manual && (
        <div className="mt-2 grid gap-2 rounded-2xl bg-slate-50 p-3 sm:grid-cols-2">
          {(["from", "to"] as const).map((key) => (
            <label key={key} className="text-xs font-semibold text-slate-500">
              {t(`tasks.${key}`)}
              <input
                type="datetime-local"
                value={manual[key]}
                onChange={(event) => setManual({ ...manual, [key]: event.target.value })}
                className={cn(inputClass, "mt-1")}
              />
            </label>
          ))}
          <input
            value={manual.note}
            onChange={(event) => setManual({ ...manual, note: event.target.value })}
            placeholder={t("tasks.note")}
            className={cn(inputClass, "sm:col-span-2")}
          />
          <button
            type="button"
            disabled={!manualValid || saving}
            onClick={saveManual}
            className={cn(round, "justify-center bg-primary text-white disabled:opacity-50 sm:col-span-2")}
          >
            {t("tasks.save")}
          </button>
        </div>
      )}

      {logs.length > 0 && (
        <>
          <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 text-xs font-semibold text-primary">
            {showAll ? t("tasks.hideEntries") : `${t("tasks.showEntries")} (${logs.length})`}
          </button>
          {showAll &&
            logs.map((log) => (
              <div key={log._id} className="mt-2 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold">{spent(log.duration)}</span> · {log.user?.fullName}
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatDateTime(log.from)}
                    {log.subTaskTitle && ` · ${log.subTaskTitle}`}
                  </p>
                  {log.note && <p className="text-xs text-slate-600">{log.note}</p>}
                </div>
                {canEdit && log.user?._id === user?._id && (
                  <button
                    type="button"
                    onClick={() => run(() => deleteLog(log._id).unwrap())}
                    aria-label={t("tasks.delete")}
                    className="rounded-lg p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
        </>
      )}
    </Section>
  );
};

export default TimeSection;
