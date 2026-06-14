"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useCallback, useSyncExternalStore } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";

import { Button } from "./shadcn/button";

interface ThemeToggleProps {
  className?: string;
  switchToDarkThemeLabel?: string;
  switchToLightThemeLabel?: string;
  onClick?: () => void;
}

export const ThemeToggle = ({
  onClick,
  switchToLightThemeLabel = "Light",
  switchToDarkThemeLabel = "Dark",
  className,
}: ThemeToggleProps) => {
  const { resolvedTheme, setTheme } = useTheme();

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const isDark = resolvedTheme === "dark";

  const handleClick = useCallback(() => {
    if (onClick) {
      onClick();
    } else {
      const nextTheme = isDark ? "light" : "dark";

      setTheme(nextTheme);
      trackUmamiEvent("theme_change", { theme: nextTheme });
    }
  }, [onClick, setTheme, isDark]);

  if (!mounted) {
    return (
      <Button
        aria-hidden
        className={className ?? "size-8 shrink-0 p-0"}
        disabled
        size="icon"
        type="button"
        variant="outline"
      >
        <Moon aria-hidden className="size-3.5 opacity-40" />
      </Button>
    );
  }

  return (
    <Button
      aria-label={isDark ? switchToLightThemeLabel : switchToDarkThemeLabel}
      className={className ?? "size-8 shrink-0 p-0"}
      onClick={handleClick}
      size="icon"
      type="button"
      variant="outline"
    >
      {isDark ? <Sun aria-hidden className="size-3.5" /> : <Moon aria-hidden className="size-3.5" />}
    </Button>
  );
};
