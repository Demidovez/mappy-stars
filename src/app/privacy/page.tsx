"use client";

import { Golos_Text } from "next/font/google";
import Link from "next/link";

import { useLocale } from "@/shared/lib/i18n";
import { PRIVACY_SECTION_KEYS } from "@/shared/lib/i18n/privacy-legal";

import { HeaderLocaleMenu } from "../header-locale-menu";

const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const CREAM = "#f7f6f4";

export default function PrivacyPage() {
  const { t } = useLocale();

  return (
    <div
      className={`${golosText.className} min-h-screen text-[#00373e] antialiased`}
      style={{ backgroundColor: CREAM }}
    >
      <header className="mx-auto flex max-w-[720px] items-center justify-between gap-4 px-4 py-6 sm:px-6">
        <Link
          href="/"
          className="cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]"
        >
          {t("termsBackHome")}
        </Link>
        <div className="flex items-center gap-3">
          <HeaderLocaleMenu />
        </div>
      </header>

      <main className="mx-auto max-w-[720px] px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <h1 className="text-balance text-3xl font-bold tracking-[0.5px] text-[#00373e] sm:text-4xl">
          {t("privacyPageTitle")}
        </h1>
        <p className="mt-3 text-sm tracking-[0.4px] text-[#00373e]/70">
          {t("privacyPageLastUpdated")}
        </p>

        <div className="mt-12 space-y-10">
          {PRIVACY_SECTION_KEYS.map(([titleKey, bodyKey]) => (
            <section key={titleKey}>
              <h2 className="text-xl font-semibold tracking-[0.5px] text-[#00373e]">
                {t(titleKey)}
              </h2>
              <div className="mt-3 space-y-3 text-[17px] leading-relaxed tracking-[0.4px] text-[#00373e]/90">
                {t(bodyKey)
                  .split(/\n\n+/)
                  .filter(Boolean)
                  .map((para, i) => (
                    <p key={`${bodyKey}-${i}`}>{para}</p>
                  ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-12 text-center text-lg text-[#b8b8b8] sm:mt-16">
          {t("homeCopyright").replace(
            "{{year}}",
            String(new Date().getFullYear()),
          )}
        </p>
      </main>
    </div>
  );
}
