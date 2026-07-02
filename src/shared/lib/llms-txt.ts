import { DEFAULT_CREDITS_PRICING } from "@/shared/lib/credits-pricing-default";
import { EXPORT_BASE_CREDIT_COST } from "@/shared/lib/export-credit-pricing";
import { estimatePosterDownloads, formatUsdPrice } from "@/shared/lib/format-marketing-pricing";
import { HOME_FAQ_ITEMS } from "@/shared/lib/home-faq";
import { translateKey } from "@/shared/lib/i18n/translate";
import { getSiteUrl, SITE_NAME } from "@/shared/lib/site-metadata";

function line(text = ""): string {
  return text;
}

function section(title: string, bodyLines: string[]): string {
  return [line(`## ${title}`), ...bodyLines.map((entry) => line(entry)), line()].join("\n");
}

export function buildLlmsTxt(): string {
  const siteUrl = getSiteUrl();
  const pricing = DEFAULT_CREDITS_PRICING;
  const freeDownloads = estimatePosterDownloads(pricing.freeSignupCredits, EXPORT_BASE_CREDIT_COST);
  const plusDownloads = estimatePosterDownloads(pricing.plusCredits, EXPORT_BASE_CREDIT_COST);
  const topupCredits = pricing.topupOptions[0]?.credits ?? pricing.topupCredits;
  const topupPrice = formatUsdPrice(pricing.topupOptions[0]?.priceUsd ?? pricing.topupUnitPriceUsd);

  const faqLines = HOME_FAQ_ITEMS.flatMap(([questionKey, answerKey]) => [
    `### ${translateKey("en", questionKey)}`,
    translateKey("en", answerKey),
    "",
  ]);

  return [
    line(`# ${SITE_NAME}`),
    line(`> ${translateKey("en", "homeMetaDescription")} Web app at ${siteUrl}. UI available in English and Russian.`),
    line(),
    section("Product", [
      "- Online editor for personalized star map posters (weddings, birthdays, anniversaries, gifts)",
      "- Enter a date, time, and place to render the night sky for that moment",
      "- Layered design: text, dates, coordinates, dividers, frames, and custom images",
      "- Export print-ready PNG or PDF (A5–A0 and custom sizes); we do not print posters",
      "- Guest editing supported; sign-in required for export and cross-device project sync",
    ]),
    section("Pricing (USD, one-time — no subscription)", [
      `- Free: $0 — ${pricing.freeSignupCredits.toLocaleString("en-US")} credits (~${freeDownloads} A4/A5 PNG exports), basic features`,
      `- Plus: ${formatUsdPrice(pricing.plusPriceUsd)} one-time — ${pricing.plusCredits.toLocaleString("en-US")} credits (~${plusDownloads} exports), all features unlocked`,
      `- Top-up: ${topupPrice} for ${topupCredits.toLocaleString("en-US")} credits (available anytime)`,
      `- Credits also cover extended export options (larger sizes, PDF format add-ons)`,
    ]),
    section("How to create a poster", [
      "1. Open the editor and add a star-map element with your date, time, and location",
      "2. Style the layout — text, colors, frames, and decorative layers",
      "3. Export a high-resolution PNG or PDF for printing",
    ]),
    section("Public pages", [
      `- ${siteUrl}/ — landing, pricing, FAQ, contact`,
      `- ${siteUrl}/privacy — privacy policy`,
      `- ${siteUrl}/terms — terms of use`,
      `- ${siteUrl}/sitemap.xml — sitemap`,
    ]),
    section("Not public (do not crawl)", [
      "- /projects — user workspace and poster editor (private user content)",
      "- /api/* — application API",
    ]),
    section("FAQ", faqLines.slice(0, -1)),
    section("Contact", [`- Email: ${translateKey("en", "homeContactEmailValue")}`, `- Website: ${siteUrl}`]),
  ].join("\n");
}
