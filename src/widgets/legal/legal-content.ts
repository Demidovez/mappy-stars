/** English legal page content (privacy & terms), rendered by LegalDocumentPage. */

export type LegalSection = readonly [title: string, body: string];

export type LegalDocumentContent = {
  lastUpdated: string;
  pageTitle: string;
  sections: readonly LegalSection[];
};

export const LEGAL_DOCUMENTS: Record<"privacy" | "terms", LegalDocumentContent> = {
  privacy: {
    pageTitle: "Privacy policy",
    lastUpdated: "Effective as of July 13, 2026.",
    sections: [
      [
        "1. Who we are and what this covers",
        "This policy describes how Mappy Stars (“we”, “us”) handles personal information when you use our website and online poster editor (the “Service”). It applies to visitors, registered users, and guest sessions unless we say otherwise.",
      ],
      [
        "2. Information we collect",
        "Account details you provide (such as email and display name), authentication data, and messages you send through contact or feedback forms. Content you add to projects (for example dates, places, captions, and layout choices) is stored so the Service can work. We also receive technical data typical for web apps: IP address, approximate location from IP, browser type, device type, timestamps, and cookies or similar technologies needed for sessions, security, and basic analytics.",
      ],
      [
        "3. How we use information",
        "We use data to provide and improve the Service, authenticate users, process exports you request, respond to support messages, prevent abuse and fraud, comply with law, and understand aggregate usage (not to sell your poster stories).",
      ],
      [
        "4. Legal bases (EEA, UK, and similar regions)",
        "Where the law requires a “legal basis”, we rely on performance of a contract (providing the Service you asked for), legitimate interests (security, product improvement, and communication proportional to your expectations), consent where we ask for it explicitly, and legal obligation where applicable.",
      ],
      [
        "5. Retention, storage, and security",
        "We keep information only as long as needed for the purposes above, including backups and legal compliance. We use industry - standard safeguards; no method of transmission or storage is completely secure, but we work to protect your data against unauthorized access and loss.",
      ],
      [
        "6. Sharing and processors",
        "We do not sell your personal information. We may share data with infrastructure and tooling providers (for example hosting, email delivery, error monitoring, or location search) who process it on our instructions under appropriate agreements. We may disclose information if required by law or to protect rights, safety, and integrity of users and the Service.\n\nWhen you use location search in the poster editor, your search text and approximate map coordinates may be sent to Geoapify (https://www.geoapify.com/) to suggest places and coordinates. Location search is powered by Geoapify. Geocoding data © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).",
      ],
      [
        "7. Your rights and choices",
        "Depending on where you live, you may have rights to access, correct, delete, or export your personal data, to object to certain processing, or to withdraw consent where processing is consent - based. You can contact us using the details on the main site. You may also lodge a complaint with a supervisory authority. If you are a child below the age at which parental consent is required in your country, you should not register; the Service is not directed at young children.",
      ],
      [
        "8. International transfers and updates",
        "Your data may be processed in countries other than your own where we or our providers operate. When required, we use appropriate safeguards (such as standard contractual clauses). We may update this policy; the effective date will change and, where the law requires, we will notify you or ask for consent again.",
      ],
    ],
  },
  terms: {
    pageTitle: "Terms of use",
    lastUpdated: "Effective as of April 23, 2026.",
    sections: [
      [
        "1. Agreement",
        "By accessing or using Mappy Stars (the “Service”), you agree to these Terms of use. If you do not agree, do not use the Service. We may update these terms from time to time; the “Effective” date above will change when we do.",
      ],
      [
        "2. What the Service is",
        "Mappy Stars is an online tool to create and edit personalized star map posters and related designs, and to export them as digital files (for example PNG or PDF). Features, limits, and availability may change as we develop the product.",
      ],
      [
        "3. Accounts and access",
        "You may need an account for certain actions (such as exporting or syncing projects). You are responsible for your login details and for activity under your account. You must provide accurate information where registration asks for it. You can stop using the Service at any time.",
      ],
      [
        "4. Your content",
        "You retain rights to the text, dates, places, and creative choices you add to your projects. To run the Service, you grant us a limited licence to store, process, and display your content solely to operate, secure, and improve Mappy Stars, and to provide exports you request.",
      ],
      [
        "5. Acceptable use",
        "You will not use the Service unlawfully, to infringe others’ rights, to distribute malware, to scrape or overload our systems without permission, or to attempt unauthorized access to our or others’ data. We may suspend or restrict access if we reasonably believe these rules are broken.",
      ],
      [
        "6. Our intellectual property",
        "The Mappy Stars name, logo, UI, software, and documentation are protected by intellectual property laws. These terms do not grant you ownership of them. You may not copy or resell the Service itself.",
      ],
      [
        "7. Disclaimers and liability",
        "The Service is provided “as is” and “as available”. Star map visuals rely on astronomical models and inputs you provide; we do not guarantee fitness for a particular purpose. To the extent permitted by law, we are not liable for indirect or consequential loss, or for loss beyond fees you paid us in the twelve months before the claim (if any). Nothing here limits liability that cannot legally be limited.",
      ],
      [
        "8. Changes and contact",
        "We may modify the Service or these terms. Continued use after changes means you accept the updated terms where the law allows. For questions about these terms, use the contact options on the main site (for example the contact form or email shown in the footer).",
      ],
    ],
  },
};
