import { buildPrivacyMetadata } from "@/shared/lib/site-metadata";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return buildPrivacyMetadata();
}

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
