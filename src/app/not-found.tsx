import Link from "next/link";

import { translateKey } from "@/shared/lib/i18n/translate";
import { buildNotFoundMetadata } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestMetadataLocale();

  return buildNotFoundMetadata(locale);
}

export default async function NotFoundPage() {
  const locale = await resolveRequestMetadataLocale();

  return (
    <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
      <main className="mx-auto flex min-h-screen max-w-[480px] flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <p className="text-sm font-medium tracking-[0.4px] text-[#00373e]/60">404</p>
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl">
          {translateKey(locale, "notFoundPageTitle")}
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed tracking-[0.3px] text-[#00373e]/80">
          {translateKey(locale, "notFoundPageDescription")}
        </p>
        <Link
          className="mt-8 inline-flex h-[54px] items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[18px] font-semibold tracking-[0.5px] text-[#f7f6f4] transition-colors duration-200 ease-out hover:bg-[#00373e]/90"
          href="/"
        >
          {translateKey(locale, "notFoundPageBackHome")}
        </Link>
      </main>
    </div>
  );
}
