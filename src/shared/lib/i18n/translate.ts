import { dictionaries, type Locale } from "./dictionaries";

export function translateKey(locale: Locale, key: string, params?: Record<string, number | string>): string {
  const template = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;

  if (!params) {
    return template;
  }

  return Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
    template,
  );
}
