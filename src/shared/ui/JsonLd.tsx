import { buildWebSiteJsonLdSchema } from "@/shared/lib/site-metadata";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

type JsonLdProps = {
  locale: Locale;
};

export const JsonLd = ({ locale }: JsonLdProps) => {
  const schema = buildWebSiteJsonLdSchema(locale);

  return <script dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} type="application/ld+json" />;
};
