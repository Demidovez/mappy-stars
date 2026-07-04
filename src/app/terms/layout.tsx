import { buildTermsMetadata } from "@/shared/lib/site-metadata";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return buildTermsMetadata();
}

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
