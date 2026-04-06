"use client";

import { Button, HStack } from "@chakra-ui/react";

import { useLocale } from "@/lib/i18n/locale-context";

export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();

  return (
    <HStack gap="2">
      <Button
        size="sm"
        variant={locale === "en" ? "solid" : "outline"}
        onClick={() => setLocale("en")}
      >
        EN
      </Button>
      <Button
        size="sm"
        variant={locale === "ru" ? "solid" : "outline"}
        onClick={() => setLocale("ru")}
      >
        RU
      </Button>
    </HStack>
  );
}
