export const CONTACT_FORM_ORIGIN_VALUES = ["editor", "error_page", "home"] as const;

export type ContactFormOrigin = (typeof CONTACT_FORM_ORIGIN_VALUES)[number];

const ORIGIN_LABELS: Record<ContactFormOrigin, { en: string; ru: string }> = {
  editor: { en: "Editor", ru: "Редактор" },
  error_page: { en: "Error page", ru: "Страница ошибки" },
  home: { en: "Home page", ru: "Главная страница" },
};

const ORIGIN_FIELD_LABEL = { en: "Opened from", ru: "Откуда" } as const;

export function formatContactFormOriginField(
  origin: ContactFormOrigin | undefined,
  locale?: "en" | "ru",
): null | { label: string; value: string } {
  if (!origin) {
    return null;
  }

  const language = locale ?? "en";

  return {
    label: ORIGIN_FIELD_LABEL[language],
    value: ORIGIN_LABELS[origin][language],
  };
}
