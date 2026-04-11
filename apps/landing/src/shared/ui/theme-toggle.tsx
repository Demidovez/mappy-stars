"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/shared/ui/shadcn/ui/button";
import { useLocale } from "@/shared/lib/i18n";

export function ThemeToggle({ onClick }: { onClick?: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <Button size="sm" variant="outline">...</Button>;
  }

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleClick}
    >
      {resolvedTheme === "dark" ? t("switchToLightTheme") : t("switchToDarkTheme")}
    </Button>
  );
}
