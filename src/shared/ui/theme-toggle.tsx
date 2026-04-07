"use client";

import { Button } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { useLocale } from "@/shared/lib/i18n";

export function ThemeToggle({ onClick }: { onClick?: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <Button size="sm">...</Button>;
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
