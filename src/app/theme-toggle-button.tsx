"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";

/** UI-only: toggles icon; wire to theme provider later. */
export function ThemeToggleButton() {
  const [isLight, setIsLight] = useState(true);

  return (
    <button
      type="button"
      onClick={() => setIsLight((v) => !v)}
      className="inline-flex cursor-pointer items-center justify-center p-0.5 text-[#00373e] transition-opacity duration-200 ease-out hover:opacity-70 focus-visible:outline-none"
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
