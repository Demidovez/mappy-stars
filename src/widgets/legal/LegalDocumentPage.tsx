import { formatTemplate } from "@/shared/lib/format-template";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

import { LEGAL_DOCUMENTS } from "./legal-content";
import { LegalPageHeader } from "./LegalPageHeader";

type LegalDocumentKind = "privacy" | "terms";

type LegalDocumentPageProps = {
  kind: LegalDocumentKind;
};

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

export const LegalDocumentPage = ({ kind }: LegalDocumentPageProps) => {
  const doc = LEGAL_DOCUMENTS[kind];
  const copyrightYear = new Date().getFullYear();

  return (
    <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
      <LegalPageHeader />

      <main className="mx-auto max-w-[720px] px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <h1 className="text-balance text-3xl font-bold tracking-[0.5px] text-[#00373e] sm:text-4xl">{doc.pageTitle}</h1>
        <p className="mt-3 text-sm tracking-[0.4px] text-[#00373e]/70">{doc.lastUpdated}</p>

        <div className="mt-12 space-y-10">
          {doc.sections.map(([title, body]) => (
            <section key={title}>
              <h2 className="text-xl font-semibold tracking-[0.5px] text-[#00373e]">{title}</h2>
              <div className="mt-3 space-y-3 text-[17px] leading-relaxed tracking-[0.4px] text-[#00373e]/90">
                {renderParagraphs(body, title)}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-12 text-center text-lg text-[#b8b8b8] sm:mt-16">
          {formatTemplate("© {{year}} Mappy Stars. All rights reserved.", { year: copyrightYear })}
        </p>
      </main>
    </div>
  );
};
