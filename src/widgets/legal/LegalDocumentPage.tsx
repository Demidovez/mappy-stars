import { PRIVACY_SECTION_KEYS, TERMS_SECTION_KEYS } from "@/shared/lib/i18n/dictionaries/legal-sections";
import { translateKey } from "@/shared/lib/i18n/translate";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

import { LegalPageHeader } from "./LegalPageHeader";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

type LegalDocumentKind = "privacy" | "terms";

type LegalDocumentPageProps = {
  kind: LegalDocumentKind;
  locale: Locale;
};

const LEGAL_PAGE_CONFIG = {
  privacy: {
    sectionKeys: PRIVACY_SECTION_KEYS,
    pageTitleKey: "privacyPageTitle",
    lastUpdatedKey: "privacyPageLastUpdated",
  },
  terms: {
    sectionKeys: TERMS_SECTION_KEYS,
    pageTitleKey: "termsPageTitle",
    lastUpdatedKey: "termsPageLastUpdated",
  },
} as const;

type LegalParagraph = {
  id: string;
  text: string;
};

function splitLegalParagraphs(body: string, bodyKey: string): LegalParagraph[] {
  return body
    .split(/\n\n+/)
    .filter(Boolean)
    .reduce<LegalParagraph[]>((paragraphs, text) => {
      paragraphs.push({
        id: `${bodyKey}-${paragraphs.length + 1}`,
        text,
      });

      return paragraphs;
    }, []);
}

function renderParagraphs(body: string, bodyKey: string) {
  return splitLegalParagraphs(body, bodyKey).map((paragraph) => <p key={paragraph.id}>{paragraph.text}</p>);
}

export const LegalDocumentPage = ({ kind, locale }: LegalDocumentPageProps) => {
  const config = LEGAL_PAGE_CONFIG[kind];
  const copyrightYear = new Date().getFullYear();

  return (
    <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
      <LegalPageHeader />

      <main className="mx-auto max-w-[720px] px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <h1 className="text-balance text-3xl font-bold tracking-[0.5px] text-[#00373e] sm:text-4xl">
          {translateKey(locale, config.pageTitleKey)}
        </h1>
        <p className="mt-3 text-sm tracking-[0.4px] text-[#00373e]/70">{translateKey(locale, config.lastUpdatedKey)}</p>

        <div className="mt-12 space-y-10">
          {config.sectionKeys.map(([titleKey, bodyKey]) => (
            <section key={titleKey}>
              <h2 className="text-xl font-semibold tracking-[0.5px] text-[#00373e]">
                {translateKey(locale, titleKey)}
              </h2>
              <div className="mt-3 space-y-3 text-[17px] leading-relaxed tracking-[0.4px] text-[#00373e]/90">
                {renderParagraphs(translateKey(locale, bodyKey), bodyKey)}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-12 text-center text-lg text-[#b8b8b8] sm:mt-16">
          {translateKey(locale, "homeCopyright", { year: copyrightYear })}
        </p>
      </main>
    </div>
  );
};
