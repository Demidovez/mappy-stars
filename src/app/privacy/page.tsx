import { LegalDocumentPage } from "@/widgets/legal/LegalDocumentPage";

export const revalidate = 3600;

export default function PrivacyPage() {
  return <LegalDocumentPage kind="privacy" />;
}
