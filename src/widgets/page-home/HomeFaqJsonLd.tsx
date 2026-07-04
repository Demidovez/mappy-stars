import { buildFaqJsonLdSchema } from "@/shared/lib/site-metadata";

export const HomeFaqJsonLd = () => {
  const schema = buildFaqJsonLdSchema();

  return <script dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} type="application/ld+json" />;
};
