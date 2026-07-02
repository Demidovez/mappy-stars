import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";
import { LegalDocumentPage } from "@/widgets/legal/LegalDocumentPage";

export const revalidate = 3600;

export default async function TermsPage() {
  const locale = await resolveRequestMetadataLocale();

  return <LegalDocumentPage kind="terms" locale={locale} />;
}
