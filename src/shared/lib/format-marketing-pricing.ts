import type { Locale } from "@/shared/lib/i18n/dictionaries";

export function formatUsdPrice(amountUsd: number): string {
  const hasFraction = !Number.isInteger(amountUsd);

  return `$${amountUsd.toLocaleString("en-US", {
    maximumFractionDigits: hasFraction ? 2 : 0,
    minimumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}

export function formatCreditsCount(value: number, locale: Locale): string {
  return value.toLocaleString(locale === "ru" ? "ru-RU" : "en-US");
}

export function applyTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((result, [key, value]) => result.replaceAll(`{{${key}}}`, value), template);
}

export function estimatePosterDownloads(credits: number, exportCost: number): number {
  if (exportCost <= 0) {
    return 0;
  }

  return Math.floor(credits / exportCost);
}
