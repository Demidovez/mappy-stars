import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";

import type { Locale } from "@/shared/lib/i18n/dictionaries";
import type { Metadata } from "next";

export const SITE_NAME = "Mappy Stars";
export const DEFAULT_SITE_URL = "https://mappy-stars.shoomit.com";

export const OG_IMAGE_PATH = "/examples/example-1.png";
export const OG_IMAGE_WIDTH = 817;
export const OG_IMAGE_HEIGHT = 1155;

const KEYWORDS_EN = [
  "star map",
  "star map poster",
  "personalized poster",
  "night sky",
  "constellation map",
  "custom poster",
  "print poster",
  "birthday gift",
  "wedding gift",
  "Mappy Stars",
] as const;

const KEYWORDS_RU = [
  "карта звёзд",
  "звёздная карта",
  "постер",
  "персональный постер",
  "ночное небо",
  "созвездия",
  "печать постера",
  "подарок",
  "Mappy Stars",
] as const;

function getDictionary(locale: Locale) {
  return locale === "ru" ? ru : en;
}

export function getSiteUrl(): string {
  const fromEnv = process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }

  return DEFAULT_SITE_URL;
}

function heroTitle(locale: Locale): string {
  return getDictionary(locale).homeHeroTitle.replace(/\n/g, " ");
}

function absoluteUrl(path: string): string {
  return new URL(path, `${getSiteUrl()}/`).toString();
}

type BuildSocialMetadataInput = {
  description: string;
  imageAlt: string;
  locale: Locale;
  title: string;
  noIndex?: boolean;
  path?: string;
};

export function buildSocialMetadata(input: BuildSocialMetadataInput): Metadata {
  const canonicalPath = input.path ?? "/";
  const canonicalUrl = absoluteUrl(canonicalPath);
  const imageUrl = absoluteUrl(OG_IMAGE_PATH);
  const keywords = input.locale === "ru" ? KEYWORDS_RU : KEYWORDS_EN;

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
      languages: {
        en: absoluteUrl(canonicalPath),
        ru: absoluteUrl(canonicalPath),
        "x-default": absoluteUrl(canonicalPath),
      },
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
      icon: "/favicon.ico",
      shortcut: "/favicon.ico",
      apple: "/favicon.ico",
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      locale: input.locale === "ru" ? "ru_RU" : "en_US",
      alternateLocale: input.locale === "ru" ? ["en_US"] : ["ru_RU"],
      images: [
        {
          url: imageUrl,
          secureUrl: imageUrl,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: input.imageAlt,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: {
        url: imageUrl,
        alt: input.imageAlt,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
      },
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
  const dictionary = getDictionary(locale);
  const title = heroTitle(locale);

  return {
    ...buildSocialMetadata({
      locale,
      title,
      description: dictionary.homeHeroSubtitle,
      imageAlt: dictionary.homeHeroPosterAlt,
      path: "/",
    }),
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
  };
}

export function buildPrivacyMetadata(locale: Locale): Metadata {
  const dictionary = getDictionary(locale);

  return buildSocialMetadata({
    locale,
    title: dictionary.privacyPageTitle,
    description: dictionary.privacyS1Body.slice(0, 160),
    imageAlt: dictionary.homeHeroPosterAlt,
    path: "/privacy",
  });
}

export function buildTermsMetadata(locale: Locale): Metadata {
  const dictionary = getDictionary(locale);

  return buildSocialMetadata({
    locale,
    title: dictionary.termsPageTitle,
    description: dictionary.termsS1Body.slice(0, 160),
    imageAlt: dictionary.homeHeroPosterAlt,
    path: "/terms",
  });
}

export function buildNoIndexMetadata(locale: Locale, title: string, description: string, path: string): Metadata {
  return buildSocialMetadata({
    locale,
    title,
    description,
    imageAlt: getDictionary(locale).homeHeroPosterAlt,
    noIndex: true,
    path,
  });
}

export function resolveRequestLocale(
  cookieValue: string | undefined,
  parseLocale: (value: string | undefined) => Locale | null,
): Locale {
  return parseLocale(cookieValue) ?? "en";
}
