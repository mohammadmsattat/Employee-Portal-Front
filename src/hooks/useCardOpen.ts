import { useSyncExternalStore } from "react";

// Which Home cards are open. Shared, so the page can give an open card more room. Remembered between visits.
const listeners = new Set<() => void>();
const state: Record<string, boolean> = {};
const key = (id: string) => `homeCard.${id}`;

const read = (id: string) => {
  if (!(id in state)) {
    try {
      state[id] = localStorage.getItem(key(id)) === "1";
    } catch {
      state[id] = false;
    }
  }
  return state[id];
};

export const toggleCard = (id: string) => {
  state[id] = !read(id);
  try {
    localStorage.setItem(key(id), state[id] ? "1" : "0");
  } catch {
    /* the choice then lasts until reload */
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useCardOpen = (id?: string) => useSyncExternalStore(subscribe, () => (id ? read(id) : false), () => false);
