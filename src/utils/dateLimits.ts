import { format } from "date-fns";

export type DateLimits = { min?: string; max?: string } | null | undefined;

// Calendar day of a saved date. Adding 12h keeps a local midnight on its own day (same as the backend)
export const dayOf = (value?: string | Date | null) =>
  value ? new Date(new Date(value).getTime() + 12 * 60 * 60 * 1000).toISOString().slice(0, 10) : "";

// Calendar day picked on screen
export const pickedDay = (value?: Date | null) => (value ? format(value, "yyyy-MM-dd") : undefined);

export const outsideLimits = (day: string, limits: DateLimits) =>
  Boolean((limits?.min && day < limits.min) || (limits?.max && day > limits.max));
