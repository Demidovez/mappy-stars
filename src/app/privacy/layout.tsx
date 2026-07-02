import { buildPrivacyMetadata } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";

import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestMetadataLocale();

  return buildPrivacyMetadata(locale);
}

export default async function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
