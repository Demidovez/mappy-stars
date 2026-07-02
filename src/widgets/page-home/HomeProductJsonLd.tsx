import { buildHowToJsonLdSchema, buildSoftwareApplicationJsonLdSchema } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";

export const HomeProductJsonLd = async () => {
  const locale = await resolveRequestMetadataLocale();
  const softwareSchema = buildSoftwareApplicationJsonLdSchema(locale);
  const howToSchema = buildHowToJsonLdSchema(locale);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} type="application/ld+json" />
      <script dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} type="application/ld+json" />
    </>
  );
};
