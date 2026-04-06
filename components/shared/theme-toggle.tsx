"use client";

import { Button } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { useLocale } from "@/lib/i18n/locale-context";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <Button size="sm">...</Button>;
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {resolvedTheme === "dark" ? t("switchToLightTheme") : t("switchToDarkTheme")}
    </Button>
  );
}
