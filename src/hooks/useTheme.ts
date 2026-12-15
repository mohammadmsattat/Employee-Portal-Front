import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
const KEY = "theme";
const listeners = new Set<() => void>();

// The choice is kept twice: in localStorage and in a cookie.
// Sign-out clears localStorage, the cookie keeps the choice alive.
const readCookie = () => document.cookie.match(/(?:^|; )theme=(dark|light)/)?.[1];

const read = (): Theme => {
  let saved: string | null | undefined;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    /* private mode */
  }
  return (saved || readCookie()) === "dark" ? "dark" : "light";
};

/** Puts the saved choice on the page. index.html does the same before first paint, so there is no flash. */
export const applyTheme = (theme: Theme = read()) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  listeners.forEach((listener) => listener());
};

export const setTheme = (theme: Theme) => {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: the cookie below still keeps it */
  }
  document.cookie = `${KEY}=${theme}; path=/; max-age=31536000; SameSite=Lax`;
  applyTheme(theme);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// What the page really shows is the truth: the button always flips what you see.
const current = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, current, () => "light" as Theme);
  return { theme, isDark: theme === "dark", toggle: () => setTheme(current() === "dark" ? "light" : "dark") };
};
