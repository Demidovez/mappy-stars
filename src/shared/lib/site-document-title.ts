import { SITE_NAME } from "@/shared/lib/site-metadata";

export function formatSiteDocumentTitle(pageTitle: string): string {
  return `${pageTitle} | ${SITE_NAME}`;
}
