import { buildSoftwareApplicationJsonLdSchema } from "@/shared/lib/site-metadata";

export const HomeProductJsonLd = () => {
  const softwareSchema = buildSoftwareApplicationJsonLdSchema();

  return <script dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} type="application/ld+json" />;
};
