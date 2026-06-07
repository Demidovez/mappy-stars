"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useCallback, useSyncExternalStore } from "react";

import { Button } from "./shadcn/button";

interface ThemeToggleProps {
  onClick?: () => void;
  switchToLightThemeLabel?: string;
  switchToDarkThemeLabel?: string;
  className?: string;
}

export function ThemeToggle({
  onClick,
  switchToLightThemeLabel = "Light",
  switchToDarkThemeLabel = "Dark",
  className,
}: ThemeToggleProps) {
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
      setTheme(isDark ? "light" : "dark");
    }
  }, [onClick, setTheme, isDark]);

  if (!mounted) {
    return (
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={className ?? "size-8 shrink-0 p-0"}
        disabled
        aria-hidden
      >
        <Moon className="size-3.5 opacity-40" aria-hidden />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={className ?? "size-8 shrink-0 p-0"}
      onClick={handleClick}
      aria-label={isDark ? switchToLightThemeLabel : switchToDarkThemeLabel}
    >
      {isDark ? <Sun className="size-3.5" aria-hidden /> : <Moon className="size-3.5" aria-hidden />}
    </Button>
  );
}
