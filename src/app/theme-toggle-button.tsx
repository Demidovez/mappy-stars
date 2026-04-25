"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";

import { cn } from "@/shared/lib/utils";

/** UI-only: toggles icon; wire to theme provider later. */
export function ThemeToggleButton({ plain = false }: { plain?: boolean }) {
  const [isLight, setIsLight] = useState(true);

  return (
    <button
      type="button"
      onClick={() => setIsLight((v) => !v)}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center p-0.5 text-[#00373e] focus-visible:outline-none",
        plain
          ? "focus-visible:ring-2 focus-visible:ring-[#00373e]/25"
          : "transition-opacity duration-200 ease-out hover:opacity-70",
      )}
      aria-label={isLight ? "Тёмная тема" : "Светлая тема"}
    >
      {isLight ? (
        <Moon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
      ) : (
        <Sun className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
      )}
    </button>
  );
}
