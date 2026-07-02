import { DEFAULT_CREDITS_PRICING } from "@/shared/lib/credits-pricing-default";
import { EXPORT_BASE_CREDIT_COST } from "@/shared/lib/export-credit-pricing";
import { estimatePosterDownloads, formatUsdPrice } from "@/shared/lib/format-marketing-pricing";
import { HOME_FAQ_ITEMS } from "@/shared/lib/home-faq";
import { dictionaries, type Locale, type TranslationKey } from "@/shared/lib/i18n/dictionaries";
import { metadataKeywords as enMetadataKeywords } from "@/shared/lib/i18n/dictionaries/en/seo";
import { metadataKeywords as ruMetadataKeywords } from "@/shared/lib/i18n/dictionaries/ru/seo";
import { OG_IMAGE_SIZE } from "@/shared/lib/og/og-image-constants";

import type { Metadata } from "next";

export const SITE_NAME = "Mappy Stars";
export const DEFAULT_SITE_URL = "https://mappy-stars.shoomit.com";

export function formatPageTitle(pageTitle: string): string {
  const trimmed = pageTitle.trim();

  if (!trimmed) {
    return SITE_NAME;
  }

  return `${trimmed} | ${SITE_NAME}`;
}

function dictionaryText(locale: Locale, key: TranslationKey): string {
  const text = dictionaries[locale][key];

  if (text === undefined) {
    return key;
  }

  return text;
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

function buildDefaultOgImageMetadata(locale: Locale) {
  const alt = dictionaryText(locale, "homeAboutIllustrationAlt");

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
  locale: Locale;
  title: string;
  noIndex?: boolean;
  path?: string;
};

export function buildSocialMetadata(input: BuildSocialMetadataInput): Metadata {
  const canonicalPath = input.path ?? "/";
  const canonicalUrl = absoluteUrl(canonicalPath);
  const keywords: readonly string[] = input.locale === "ru" ? ruMetadataKeywords : enMetadataKeywords;
  const ogImage = buildDefaultOgImageMetadata(input.locale);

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
      locale: input.locale === "ru" ? "ru_RU" : "en_US",
      alternateLocale: input.locale === "ru" ? ["en_US"] : ["ru_RU"],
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

export function buildRootMetadata(locale: Locale): Metadata {
  const title = dictionaryText(locale, "homePageTitle");

  return {
    ...buildSocialMetadata({
      locale,
      title,
      description: dictionaryText(locale, "homeMetaDescription"),
      path: "/",
    }),
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
  };
}

export function buildPrivacyMetadata(locale: Locale): Metadata {
  return buildSocialMetadata({
    locale,
    title: dictionaryText(locale, "privacyPageTitle"),
    description: dictionaryText(locale, "privacyS1Body").slice(0, 160),
    path: "/privacy",
  });
}

export function buildTermsMetadata(locale: Locale): Metadata {
  return buildSocialMetadata({
    locale,
    title: dictionaryText(locale, "termsPageTitle"),
    description: dictionaryText(locale, "termsS1Body").slice(0, 160),
    path: "/terms",
  });
}

export function buildNoIndexMetadata(locale: Locale, title: string, description: string, path: string): Metadata {
  const brandedTitle = formatPageTitle(title);

  return {
    ...buildSocialMetadata({
      locale,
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

export function buildNotFoundMetadata(locale: Locale): Metadata {
  return buildNoIndexMetadata(
    locale,
    dictionaryText(locale, "notFoundPageTitle"),
    dictionaryText(locale, "notFoundPageDescription"),
    "/404",
  );
}

/** @deprecated Use resolveRequestMetadataLocale from site-metadata.server or resolveMetadataLocale. */
export function resolveRequestLocale(
  cookieValue: string | undefined,
  parseLocale: (value: string | undefined) => Locale | null,
): Locale {
  return parseLocale(cookieValue) ?? "en";
}

export function buildWebSiteJsonLdSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: getSiteUrl(),
    description: dictionaryText(locale, "homeMetaDescription"),
    inLanguage: locale === "ru" ? "ru-RU" : "en-US",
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

export function buildFaqJsonLdSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ_ITEMS.map(([questionKey, answerKey]) => ({
      "@type": "Question",
      name: dictionaryText(locale, questionKey),
      acceptedAnswer: {
        "@type": "Answer",
        text: dictionaryText(locale, answerKey),
      },
    })),
  };
}

function buildPricingOfferDescription(locale: Locale, credits: number, downloads: number, extra?: string): string {
  const creditsLabel = credits.toLocaleString(locale === "ru" ? "ru-RU" : "en-US");
  const base = `${creditsLabel} credits (~${downloads} A4/A5 PNG exports)`;

  if (!extra) {
    return base;
  }

  return `${base}. ${extra}`;
}

export function buildSoftwareApplicationJsonLdSchema(locale: Locale) {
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
    description: dictionaryText(locale, "homeMetaDescription"),
    inLanguage: locale === "ru" ? "ru-RU" : "en-US",
    offers: [
      {
        "@type": "Offer",
        name: dictionaryText(locale, "homeSvcFreeTitle"),
        price: "0",
        priceCurrency: "USD",
        description: buildPricingOfferDescription(locale, pricing.freeSignupCredits, freeDownloads),
      },
      {
        "@type": "Offer",
        name: dictionaryText(locale, "homeSvcPlusTitle"),
        price: String(pricing.plusPriceUsd),
        priceCurrency: "USD",
        description: buildPricingOfferDescription(
          locale,
          pricing.plusCredits,
          plusDownloads,
          dictionaryText(locale, "homeSvcPlusBadge"),
        ),
      },
      {
        "@type": "Offer",
        name: "Credit top-up",
        price: String(pricing.topupOptions[0]?.priceUsd ?? pricing.topupUnitPriceUsd),
        priceCurrency: "USD",
        description: `${topupPrice} for ${topupCredits.toLocaleString(locale === "ru" ? "ru-RU" : "en-US")} credits`,
      },
    ],
    featureList: [
      dictionaryText(locale, "homeAboutTitle"),
      dictionaryText(locale, "homeCommunityTitleEmphasis") + dictionaryText(locale, "homeCommunityTitleAfter"),
      dictionaryText(locale, "homeSvcCoachingP1"),
    ],
  };
}

export function buildHowToJsonLdSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: dictionaryText(locale, "homeAboutTitle"),
    description: dictionaryText(locale, "homeAboutBodyBefore") + dictionaryText(locale, "homeAboutBodyEmphasis"),
    step: [
      {
        "@type": "HowToStep",
        position: 1,
        name: dictionaryText(locale, "homeAboutEyebrow"),
        text: dictionaryText(locale, "homeSvcCoachingP1"),
      },
      {
        "@type": "HowToStep",
        position: 2,
        name:
          dictionaryText(locale, "homeSvcCoachingTitleBefore") + dictionaryText(locale, "homeSvcCoachingTitleEmphasis"),
        text: dictionaryText(locale, "homeSvcCoachingP2"),
      },
      {
        "@type": "HowToStep",
        position: 3,
        name: dictionaryText(locale, "homeCommunityTitleEmphasis"),
        text: dictionaryText(locale, "homeCommunityBody"),
      },
    ],
  };
}
