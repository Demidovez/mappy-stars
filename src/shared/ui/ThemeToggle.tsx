"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useCallback, useSyncExternalStore } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";

import { Button } from "./shadcn/button";

interface ThemeToggleProps {
  className?: string;
  iconClassName?: string;
  switchToDarkThemeLabel?: string;
  switchToLightThemeLabel?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  onClick?: () => void;
}

export const ThemeToggle = ({
  onClick,
  switchToLightThemeLabel = "Light",
  switchToDarkThemeLabel = "Dark",
  className,
  iconClassName = "size-3.5",
  variant = "outline",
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
        className={cn(className ?? "size-8 shrink-0 p-0", "disabled:opacity-100")}
        disabled
        size="icon"
        tabIndex={-1}
        type="button"
        variant={variant}
      >
        <Moon aria-hidden className={iconClassName} />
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
      variant={variant}
    >
      {isDark ? <Sun aria-hidden className={iconClassName} /> : <Moon aria-hidden className={iconClassName} />}
    </Button>
  );
};
