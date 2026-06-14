import { cookies } from "next/headers";
import { ImageResponse } from "next/og";

import { dictionaries, type Locale, type TranslationKey } from "@/shared/lib/i18n/dictionaries";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { CONSTELLATION_1_DATA_URI, CONSTELLATION_2_DATA_URI } from "@/shared/lib/og/constellation-data-uris";
import { POSTER_DATA_URI } from "@/shared/lib/og/poster-data-uri";
import { resolveRequestLocale } from "@/shared/lib/site-metadata";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

export const OG_IMAGE_CONTENT_TYPE = "image/png";

const CREAM = "#f7f6f4";
const HERO_BACKGROUND = "#f9e6d0";
const BRAND_COLOR = "#00373e";
const UNDERLINE_COLOR = "#e6c419";

export type OgImageContent = {
  alt: string;
  cta: string;
  subtitle: string;
  titleEmphasis: string;
  titleLeadLines: string[];
  titleLeadPrefix: string;
};

function dictionaryText(locale: Locale, key: TranslationKey): string {
  const text = dictionaries[locale][key] ?? dictionaries.en[key];

  if (text === undefined) {
    return key;
  }

  return text;
}

export function buildOgImageContent(locale: Locale): OgImageContent {
  const titleLeadParts = dictionaryText(locale, "homeHeroTitleLead")
    .split("\n")
    .map((line) => line.trimEnd());

  return {
    alt: dictionaryText(locale, "homeHeroPosterAlt"),
    cta: dictionaryText(locale, "homeHeroCta"),
    subtitle: dictionaryText(locale, "homeHeroSubtitle"),
    titleLeadLines: titleLeadParts.slice(0, 2),
    titleLeadPrefix: titleLeadParts[2] ?? "",
    titleEmphasis: dictionaryText(locale, "homeHeroTitleEmphasis"),
  };
}

export async function getOgImageContent(): Promise<OgImageContent> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);

  return buildOgImageContent(locale);
}

async function loadGolosFont(weight: 400 | 700): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Golos+Text:wght@${weight}`).then((response) =>
      response.text(),
    );

    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];

    if (!url) {
      return null;
    }

    const fontResponse = await fetch(url);

    return fontResponse.ok ? await fontResponse.arrayBuffer() : null;
  } catch {
    return null;
  }
}

async function loadFonts() {
  const [fontRegular, fontBold] = await Promise.all([loadGolosFont(400), loadGolosFont(700)]);
  const fonts = [];

  if (fontRegular) {
    fonts.push({ name: "Golos Text", data: fontRegular, weight: 400 as const, style: "normal" as const });
  }

  if (fontBold) {
    fonts.push({ name: "Golos Text", data: fontBold, weight: 700 as const, style: "normal" as const });
  }

  return fonts;
}

const HandUnderline = () => {
  return (
    <svg fill="none" height="18" viewBox="-10 -6 180 36" width="140">
      <path
        d="M5 16c18-9 36 9 58 2s42-10 62 5 28-7 35-10"
        opacity={0.92}
        stroke={UNDERLINE_COLOR}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={5}
      />
    </svg>
  );
};

export async function createOgImageResponse(content: OgImageContent) {
  const fonts = await loadFonts();
  const posterSrc = POSTER_DATA_URI;

  return new ImageResponse(
    <div
      style={{
        background: CREAM,
        display: "flex",
        fontFamily: "Golos Text",
        height: "100%",
        padding: "20px 24px",
        width: "100%",
      }}
    >
      <div
        style={{
          background: HERO_BACKGROUND,
          borderRadius: 48,
          display: "flex",
          flex: 1,
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          height={72}
          src={CONSTELLATION_2_DATA_URI}
          style={{
            height: 72,
            left: 36,
            position: "absolute",
            top: 28,
            width: 72,
          }}
          width={72}
        />

        <div
          style={{
            display: "flex",
            flex: 1,
            padding: "48px 40px 48px 56px",
          }}
        >
          <div
            style={{
              display: "flex",
              flex: 1,
              flexDirection: "column",
              justifyContent: "center",
              paddingRight: 24,
              position: "relative",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", marginBottom: 20 }}>
              {content.titleLeadLines.map((line) => (
                <div
                  key={line}
                  style={{
                    color: BRAND_COLOR,
                    display: "flex",
                    fontSize: 50,
                    fontWeight: 700,
                    letterSpacing: "0.5px",
                    lineHeight: 1.08,
                    marginBottom: 4,
                  }}
                >
                  {line}
                </div>
              ))}

              <div
                style={{
                  alignItems: "flex-end",
                  display: "flex",
                  flexWrap: "nowrap",
                }}
              >
                <div
                  style={{
                    color: BRAND_COLOR,
                    display: "flex",
                    fontSize: 50,
                    fontWeight: 700,
                    letterSpacing: "0.5px",
                    lineHeight: 1.08,
                  }}
                >
                  {content.titleLeadPrefix}
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      color: BRAND_COLOR,
                      display: "flex",
                      fontSize: 50,
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                      lineHeight: 1.08,
                    }}
                  >
                    {content.titleEmphasis}
                  </div>
                  <HandUnderline />
                </div>
              </div>
            </div>

            <div
              style={{
                color: BRAND_COLOR,
                display: "flex",
                fontSize: 22,
                fontWeight: 400,
                letterSpacing: "0.5px",
                lineHeight: 1.35,
                marginBottom: 28,
                maxWidth: 480,
              }}
            >
              {content.subtitle}
            </div>

            <div
              style={{
                alignItems: "center",
                background: BRAND_COLOR,
                borderRadius: 100,
                color: "#ffffff",
                display: "flex",
                fontSize: 18,
                fontWeight: 600,
                height: 44,
                justifyContent: "center",
                letterSpacing: "0.5px",
                minWidth: 130,
                padding: "0 32px",
              }}
            >
              {content.cta}
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt=""
              height={64}
              src={CONSTELLATION_1_DATA_URI}
              style={{
                bottom: 36,
                height: 64,
                left: 200,
                position: "absolute",
                width: 64,
              }}
              width={64}
            />
          </div>

          <div
            style={{
              alignItems: "center",
              display: "flex",
              justifyContent: "center",
              width: 340,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={content.alt}
              height={420}
              src={posterSrc}
              style={{
                objectFit: "contain",
              }}
              width={298}
            />
          </div>
        </div>
      </div>
    </div>,
    {
      ...OG_IMAGE_SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
    },
  );
}
