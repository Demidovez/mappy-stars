import { dictionaries, type Locale, type TranslationKey } from "@/shared/lib/i18n/dictionaries";
import { metadataKeywords as enMetadataKeywords } from "@/shared/lib/i18n/dictionaries/en/seo";
import { metadataKeywords as ruMetadataKeywords } from "@/shared/lib/i18n/dictionaries/ru/seo";

import type { Metadata } from "next";

export const SITE_NAME = "Mappy Stars";
export const DEFAULT_SITE_URL = "https://mappy-stars.shoomit.com";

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
    themeColor: "#00373e",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon.svg", type: "image/svg+xml" },
      ],
      shortcut: "/favicon.ico",
      apple: "/favicon-32x32.png",
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      locale: input.locale === "ru" ? "ru_RU" : "en_US",
      alternateLocale: input.locale === "ru" ? ["en_US"] : ["ru_RU"],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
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
  return buildSocialMetadata({
    locale,
    title,
    description,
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
    },
  };
}
