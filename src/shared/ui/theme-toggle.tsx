"use client";

import { Button } from "./shadcn/button";
import { useTheme } from "./theme-provider";

interface ThemeToggleProps {
  onClick?: () => void;
  switchToLightThemeLabel?: string;
  switchToDarkThemeLabel?: string;
}

export function ThemeToggle({
  onClick,
  switchToLightThemeLabel = "Light",
  switchToDarkThemeLabel = "Dark",
}: ThemeToggleProps) {
  const { resolvedTheme, mounted, toggleTheme } = useTheme();

  if (!mounted) {
    return (
      <Button size="sm" variant="outline">
        ...
      </Button>
    );
  }

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      toggleTheme();
    }
  };

  return (
    <Button size="sm" variant="outline" onClick={handleClick}>
      {resolvedTheme === "dark"
        ? switchToLightThemeLabel
        : switchToDarkThemeLabel}
    </Button>
  );
}
