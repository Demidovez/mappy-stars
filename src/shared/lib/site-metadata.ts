import { DEFAULT_CREDITS_PRICING } from "@/shared/lib/credits-pricing-default";
import { EXPORT_BASE_CREDIT_COST } from "@/shared/lib/export-credit-pricing";
import { estimatePosterDownloads, formatUsdPrice } from "@/shared/lib/format-marketing-pricing";
import { HOME_FAQ_ITEMS } from "@/shared/lib/home-faq";
import { OG_IMAGE_SIZE } from "@/shared/lib/og/og-image-constants";

import type { Metadata } from "next";

export const SITE_NAME = "Mappy Stars";
export const DEFAULT_SITE_URL = "https://mappy-stars.shoomit.com";

const METADATA_KEYWORDS = [
  "star map",
  "custom star map",
  "personalized star map",
  "personalized poster",
  "star map poster",
  "star map generator",
  "create star map",
  "night sky poster",
  "custom night sky",
  "personalized night sky",
  "star chart",
  "constellation map",
  "printable star map",
  "wedding star map",
  "anniversary star map",
  "birthday star map",
  "birth star map",
  "the night we met",
  "stars on my birthday",
  "stars on our wedding day",
  "custom celestial map",
  "Mappy Stars",
] as const;

export function formatPageTitle(pageTitle: string): string {
  const trimmed = pageTitle.trim();

  if (!trimmed) {
    return SITE_NAME;
  }

  return `${trimmed} | ${SITE_NAME}`;
}

export function getSiteUrl(): string {
  const fromEnv = process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }

  return DEFAULT_SITE_URL;
}

function absoluteUrl(path: string): string {
  return new URL(path, `${getSiteUrl()}/`).toString();
}

function buildDefaultOgImageUrl(): string {
  return absoluteUrl("/opengraph-image/default");
}

function buildDefaultOgImageMetadata() {
  const alt = "Illustration of a smiling person under a star map, remembering a happy moment with a loved one";

  return {
    url: buildDefaultOgImageUrl(),
    width: OG_IMAGE_SIZE.width,
    height: OG_IMAGE_SIZE.height,
    alt,
    type: "image/png",
  };
}

type BuildSocialMetadataInput = {
  description: string;
  title: string;
  noIndex?: boolean;
  path?: string;
};

export function buildSocialMetadata(input: BuildSocialMetadataInput): Metadata {
  const canonicalPath = input.path ?? "/";
  const canonicalUrl = absoluteUrl(canonicalPath);
  const keywords: readonly string[] = METADATA_KEYWORDS;
  const ogImage = buildDefaultOgImageMetadata();

  return {
    title: input.title,
    description: input.description,
    metadataBase: new URL(getSiteUrl()),
    applicationName: SITE_NAME,
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "design",
    keywords: [...keywords],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: input.noIndex
      ? { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: "/apple-touch-icon.png",
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      locale: "en_US",
      alternateLocale: [],
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [ogImage.url],
    },
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "default",
    },
    formatDetection: {
      telephone: false,
    },
  };
}

export function buildRootMetadata(): Metadata {
  const title = "Mappy Stars - Your date. Your stars. Your story";

  return {
    ...buildSocialMetadata({
      title,
      description:
        "Create a star map for your date and place. Design in the editor, export print-ready PNG or PDF — weddings and gifts.",
      path: "/",
    }),
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
  };
}

export function buildPrivacyMetadata(): Metadata {
  return buildSocialMetadata({
    title: "Privacy policy",
    description:
      "This policy describes how Mappy Stars (“we”, “us”) handles personal information when you use our website and online poster editor (the “Service”). It applies to visitors, registered users, and guest sessions unless we say otherwise.".slice(
        0,
        160,
      ),
    path: "/privacy",
  });
}

export function buildTermsMetadata(): Metadata {
  return buildSocialMetadata({
    title: "Terms of use",
    description:
      "By accessing or using Mappy Stars (the “Service”), you agree to these Terms of use. If you do not agree, do not use the Service. We may update these terms from time to time; the “Effective” date above will change when we do.".slice(
        0,
        160,
      ),
    path: "/terms",
  });
}

export function buildNoIndexMetadata(title: string, description: string, path: string): Metadata {
  const brandedTitle = formatPageTitle(title);

  return {
    ...buildSocialMetadata({
      title: brandedTitle,
      description,
      noIndex: true,
      path,
    }),
    title: {
      absolute: brandedTitle,
    },
  };
}

export function buildNotFoundMetadata(): Metadata {
  return buildNoIndexMetadata(
    "Page not found",
    "The page you are looking for does not exist or has been moved.",
    "/404",
  );
}

export function buildWebSiteJsonLdSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: getSiteUrl(),
    description:
      "Create a star map for your date and place. Design in the editor, export print-ready PNG or PDF — weddings and gifts.",
    inLanguage: "en-US",
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: getSiteUrl(),
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/android-chrome-512x512.png"),
      },
    },
  };
}

export function buildFaqJsonLdSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ_ITEMS.map(([questionKey, answerKey]) => ({
      "@type": "Question",
      name: questionKey,
      acceptedAnswer: {
        "@type": "Answer",
        text: answerKey,
      },
    })),
  };
}

function buildPricingOfferDescription(credits: number, downloads: number, extra?: string): string {
  const creditsLabel = credits.toLocaleString("en-US");
  const base = `${creditsLabel} credits (~${downloads} A4/A5 PNG exports)`;

  if (!extra) {
    return base;
  }

  return `${base}. ${extra}`;
}

export function buildSoftwareApplicationJsonLdSchema() {
  const pricing = DEFAULT_CREDITS_PRICING;
  const freeDownloads = estimatePosterDownloads(pricing.freeSignupCredits, EXPORT_BASE_CREDIT_COST);
  const plusDownloads = estimatePosterDownloads(pricing.plusCredits, EXPORT_BASE_CREDIT_COST);
  const topupCredits = pricing.topupOptions[0]?.credits ?? pricing.topupCredits;
  const topupPrice = formatUsdPrice(pricing.topupOptions[0]?.priceUsd ?? pricing.topupUnitPriceUsd);

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    url: getSiteUrl(),
    description:
      "Create a star map for your date and place. Design in the editor, export print-ready PNG or PDF — weddings and gifts.",
    inLanguage: "en-US",
    offers: [
      {
        "@type": "Offer",
        name: "Free Plan",
        price: "0",
        priceCurrency: "USD",
        description: buildPricingOfferDescription(pricing.freeSignupCredits, freeDownloads),
      },
      {
        "@type": "Offer",
        name: "Plus Plan",
        price: String(pricing.plusPriceUsd),
        priceCurrency: "USD",
        description: buildPricingOfferDescription(pricing.plusCredits, plusDownloads, "one-time"),
      },
      {
        "@type": "Offer",
        name: "Credit top-up",
        price: String(pricing.topupOptions[0]?.priceUsd ?? pricing.topupUnitPriceUsd),
        priceCurrency: "USD",
        description: `${topupPrice} for ${topupCredits.toLocaleString("en-US")} credits`,
      },
    ],
    featureList: [
      "Create your star map in a minute",
      "Export" + " in high resolution",
      "An online editor for star map posters: enter the date, time, and place — and see the stars exactly as they were at your special moment.",
    ],
  };
}
