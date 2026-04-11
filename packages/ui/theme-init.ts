export type Theme = "light" | "dark" | "system";

export const THEME_KEY = "theme";

export const getSystemTheme = (): "light" | "dark" => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

export const applyTheme = (theme: Theme) => {
  if (typeof window === "undefined") return;

  const root = window.document.documentElement;
  const resolvedTheme = theme === "system" ? getSystemTheme() : theme;

  root.classList.remove("light", "dark");
  root.classList.add(resolvedTheme);
  root.style.colorScheme = resolvedTheme;
};

/** Inline script for <head> to avoid theme flash (FOUC). */
export const themeInitScript = `
  (function() {
    try {
      var theme = localStorage.getItem('${THEME_KEY}') || 'system';
      var resolvedTheme = theme;
      if (theme === 'system') {
        resolvedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.documentElement.classList.add(resolvedTheme);
      document.documentElement.style.colorScheme = resolvedTheme;
    } catch (e) {}
  })();
`;
