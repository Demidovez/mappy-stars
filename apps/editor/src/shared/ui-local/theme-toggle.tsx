"use client";

import { Button } from "@mappy-stars/ui";
import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  onClick: () => void;
}

export function ThemeToggle({ onClick }: ThemeToggleProps) {
  return (
    <Button variant="outline" size="icon" onClick={onClick}>
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
