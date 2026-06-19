"use client";

import Link from "next/link";

import { PRIVACY_SECTION_KEYS, useLocale } from "@/shared/lib/i18n";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";
import { MarketingStickyHeader } from "@/widgets/header/MarketingStickyHeader";

export default function PrivacyPage() {
  const { t } = useLocale();

  return (
    <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
      <MarketingStickyHeader maxWidth="720">
        <div className="flex items-center justify-between gap-4 py-4">
          <Link
            className="cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:border-[#00373e] focus-visible:outline-none"
            href="/"
          >
            {t("termsBackHome")}
          </Link>
          <div className="flex items-center gap-3">
            <HeaderLocaleMenu />
          </div>
        </div>
      </MarketingStickyHeader>

      <main className="mx-auto max-w-[720px] px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <h1 className="text-balance text-3xl font-bold tracking-[0.5px] text-[#00373e] sm:text-4xl">
          {t("privacyPageTitle")}
        </h1>
        <p className="mt-3 text-sm tracking-[0.4px] text-[#00373e]/70">{t("privacyPageLastUpdated")}</p>

        <div className="mt-12 space-y-10">
          {PRIVACY_SECTION_KEYS.map(([titleKey, bodyKey]) => (
            <section key={titleKey}>
              <h2 className="text-xl font-semibold tracking-[0.5px] text-[#00373e]">{t(titleKey)}</h2>
              <div className="mt-3 space-y-3 text-[17px] leading-relaxed tracking-[0.4px] text-[#00373e]/90">
                {t(bodyKey)
                  .split(/\n\n+/)
                  .filter(Boolean)
                  .map((para) => (
                    <p key={`${bodyKey}-${para}`}>{para}</p>
                  ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-12 text-center text-lg text-[#b8b8b8] sm:mt-16">
          {t("homeCopyright").replace("{{year}}", String(new Date().getFullYear()))}
        </p>
      </main>
    </div>
  );
}
