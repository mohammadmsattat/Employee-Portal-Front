import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
const KEY = "theme";
const listeners = new Set<() => void>();

const read = (): Theme => {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

/** Puts the saved choice on the page. index.html does the same before first paint, so there is no flash. */
export const applyTheme = (theme: Theme = read()) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
};

export const setTheme = (theme: Theme) => {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: the choice lasts until reload */
  }
  applyTheme(theme);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, read, () => "light" as Theme);
  return { theme, isDark: theme === "dark", toggle: () => setTheme(theme === "dark" ? "light" : "dark") };
};
