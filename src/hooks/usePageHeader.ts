// A page tells the phone header what to show (its title and one small line). Pages that say nothing get the greeting.
import { useEffect, useSyncExternalStore } from "react";

type PageHeader = { title: string; subtitle?: string } | null;

let current: PageHeader = null;
const listeners = new Set<() => void>();

const set = (next: PageHeader) => {
  current = next;
  listeners.forEach((listener) => listener());
};

export const usePageHeader = (title?: string, subtitle?: string) => {
  useEffect(() => {
    if (!title) return;
    set({ title, subtitle });
    return () => set(null);
  }, [title, subtitle]);
};

export const useHeaderContent = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => current,
    () => null,
  );
