import { buildFaqJsonLdSchema } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";

export const HomeFaqJsonLd = async () => {
  const locale = await resolveRequestMetadataLocale();
  const schema = buildFaqJsonLdSchema(locale);

  return <script dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} type="application/ld+json" />;
};
