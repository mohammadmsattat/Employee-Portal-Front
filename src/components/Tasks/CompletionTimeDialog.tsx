import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { onAskCompletionTime, type Completion } from "./completionTime";

const QUICK = [0.5, 1, 2, 4, 8];
const field = "h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-primary";

/** Asks how long a task took, before it is completed. Mounted once, in App. */
const CompletionTimeDialog = () => {
  const { t } = useTranslation();
  const answer = useRef<((completion: Completion | null) => void) | null>(null);
  const [open, setOpen] = useState(false);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [noTime, setNoTime] = useState(false);
  const [reason, setReason] = useState("");
  const [timerMs, setTimerMs] = useState(0);
  const [byHand, setByHand] = useState(false);

  useEffect(() => {
    onAskCompletionTime((unsaved, resolve) => {
      answer.current?.(null);
      answer.current = resolve;
      setHours("");
      setMinutes("");
      setReason("");
      setNoTime(false);
      setTimerMs(unsaved);
      setByHand(false);
      setOpen(true);
    });
    return () => onAskCompletionTime(null);
  }, []);

  const close = (completion: Completion | null) => {
    answer.current?.(completion);
    answer.current = null;
    setOpen(false);
  };

  const total = (Number(hours) || 0) + (Number(minutes) || 0) / 60;
  // under a minute on the timer is not worth offering
  const hasTimer = timerMs >= 60000;
  const useTimer = hasTimer && !byHand && !noTime;
  const valid = useTimer || (noTime ? Boolean(reason.trim()) : total > 0 && total <= 1000);
  const timerTime = [
    Math.floor(timerMs / 3600000) && `${Math.floor(timerMs / 3600000)}${t("tasks.hourShort")}`,
    `${Math.floor((timerMs % 3600000) / 60000)}${t("tasks.minuteShort")}`,
  ]
    .filter(Boolean)
    .join(" ");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    if (useTimer) close({ useTimer: true });
    else close(noTime ? { noTimeReason: reason.trim() } : { hours: total });
  };

  const number = (label: string, value: string, set: (v: string) => void, max: number) => (
    <label className="text-xs font-semibold text-slate-500">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={value}
        onChange={(event) => set(event.target.value)}
        className={cn(field, "mt-1")}
      />
    </label>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && close(null)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-[#0f172a]/40" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[91] w-[calc(100%-24px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 shadow-2xl">
          <DialogPrimitive.Title className="text-lg font-semibold text-slate-900">
            {t("tasks.completion.title")}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-1 text-sm text-slate-500">
            {t(noTime ? "tasks.completion.reasonHint" : useTimer ? "tasks.completion.timerHint" : "tasks.completion.hint")}
          </DialogPrimitive.Description>

          <form onSubmit={submit} className="mt-4 space-y-3">
            {useTimer ? (
              <p dir="ltr" className="rounded-2xl bg-slate-50 px-4 py-3 text-center text-2xl font-semibold tabular-nums text-slate-900">
                {timerTime}
              </p>
            ) : noTime ? (
              <input
                autoFocus
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t("tasks.completion.reason")}
                className={field}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {number(t("tasks.completion.hours"), hours, setHours, 1000)}
                  {number(t("tasks.completion.minutes"), minutes, setMinutes, 59)}
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setHours(String(Math.floor(value)));
                        setMinutes(String((value % 1) * 60));
                      }}
                      className={cn(
                        "h-9 rounded-full px-4 text-sm font-semibold",
                        total === value ? "bg-primary text-white" : "bg-slate-100 text-slate-700",
                      )}
                    >
                      {value < 1 ? `${value * 60}${t("tasks.minuteShort")}` : `${value}${t("tasks.hourShort")}`}
                    </button>
                  ))}
                </div>
              </>
            )}

            {hasTimer && !useTimer && !noTime && (
              <p className="text-xs text-amber-700">{t("tasks.completion.timerDiscarded", { time: timerTime })}</p>
            )}

            <div className="flex flex-wrap gap-4">
              {hasTimer && !noTime && (
                <button type="button" onClick={() => setByHand((v) => !v)} className="text-xs font-semibold text-primary">
                  {t(byHand ? "tasks.completion.useTimer" : "tasks.completion.typeInstead")}
                </button>
              )}
              <button type="button" onClick={() => setNoTime((v) => !v)} className="text-xs font-semibold text-primary">
                {t(noTime ? "tasks.completion.enterTime" : "tasks.completion.noTimeSpent")}
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => close(null)} className="h-11 rounded-full px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                {t("tasks.completion.cancel")}
              </button>
              <button type="submit" disabled={!valid} className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white disabled:opacity-50">
                {t("tasks.completion.complete")}
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

export default CompletionTimeDialog;
