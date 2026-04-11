"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";

import {
  applyTheme,
  getSystemTheme,
  type Theme,
  THEME_KEY,
} from "./theme-init";

export type { Theme } from "./theme-init";

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "system";
    return (localStorage.getItem(THEME_KEY) as Theme) || "system";
  });

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const resolvedTheme = !mounted
    ? theme === "dark"
      ? "dark"
      : "light"
    : theme === "system"
      ? getSystemTheme()
      : theme;

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
    applyTheme(newTheme);
  }, []);

  useLayoutEffect(() => {
    const stored = (localStorage.getItem(THEME_KEY) as Theme) || "system";
    queueMicrotask(() => {
      setThemeState(stored);
      applyTheme(stored);
    });
  }, []);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) {
        const newTheme = (e.newValue as Theme) || "system";
        setThemeState(newTheme);
        applyTheme(newTheme);
      }
    };

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (theme === "system") {
        applyTheme("system");
      }
    };

    window.addEventListener("storage", handleStorage);
    mediaQuery.addEventListener("change", handleSystemChange);

    return () => {
      window.removeEventListener("storage", handleStorage);
      mediaQuery.removeEventListener("change", handleSystemChange);
    };
  }, [theme]);

  return {
    theme,
    resolvedTheme,
    setTheme,
    mounted,
    isDark: resolvedTheme === "dark",
    toggleTheme: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
  };
}
