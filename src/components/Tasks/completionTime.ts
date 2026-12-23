// Completing a task needs the time spent. When the server says none is recorded,
// the API layer asks here, and CompletionTimeDialog shows the question.
export type Completion = { hours: number } | { noTimeReason: string } | { useTimer: true };

// timerMs: time the timer holds for the task that is not saved yet
type Ask = (timerMs: number, answer: (completion: Completion | null) => void) => void;

let show: Ask | null = null;

export const onAskCompletionTime = (handler: Ask | null) => {
  show = handler;
};

export const askCompletionTime = (timerMs = 0) =>
  new Promise<Completion | null>((resolve) => (show ? show(timerMs, resolve) : resolve(null)));
