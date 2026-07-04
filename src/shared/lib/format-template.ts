/** Generic `{{name}}` placeholder interpolation (replaces the i18n interpolation path). */
export function formatTemplate(template: string, params: Record<string, number | string>): string {
  return Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
    template,
  );
}
