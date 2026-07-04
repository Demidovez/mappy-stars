import { buildWebSiteJsonLdSchema } from "@/shared/lib/site-metadata";

export const JsonLd = () => {
  const schema = buildWebSiteJsonLdSchema();

  return <script dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} type="application/ld+json" />;
};
