import { buildTermsMetadata } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";

import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestMetadataLocale();

  return buildTermsMetadata(locale);
}

export default async function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
