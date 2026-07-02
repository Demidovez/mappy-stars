import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";
import { LegalDocumentPage } from "@/widgets/legal/LegalDocumentPage";

export const revalidate = 3600;

export default async function PrivacyPage() {
  const locale = await resolveRequestMetadataLocale();

  return <LegalDocumentPage kind="privacy" locale={locale} />;
}
