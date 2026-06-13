import { cookies } from "next/headers";

import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { resolveRequestLocale, SITE_NAME } from "@/shared/lib/site-metadata";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

export const OG_IMAGE_CONTENT_TYPE = "image/png";

const INTER_FONT_REGULAR_URL =
  "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfMZg.ttf";

const INTER_FONT_SEMIBOLD_URL =
  "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuGKYMZg.ttf";

const HERO_BACKGROUND = "#f9e6d0";
const BRAND_COLOR = "#00373e";
const POSTER_IMAGE_PATH = "public/examples/example-1.png";

export type OgImageContent = {
  alt: string;
  brandName: string;
  headlineLines: string[];
  subtitle: string;
};

export async function getOgImageContent(): Promise<OgImageContent> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);
  const dictionary = locale === "ru" ? ru : en;

  return {
    alt: dictionary.homeHeroPosterAlt,
    brandName: SITE_NAME,
    headlineLines: dictionary.homeHeroTitle
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    subtitle: dictionary.homeHeroSubtitle,
  };
}

async function loadFonts() {
  const [fontRegular, fontSemiBold] = await Promise.all([
    fetch(INTER_FONT_REGULAR_URL).then((response) => response.arrayBuffer()),
    fetch(INTER_FONT_SEMIBOLD_URL).then((response) => response.arrayBuffer()),
  ]);

  return [
    { name: "Inter", data: fontRegular, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: fontSemiBold, weight: 600 as const, style: "normal" as const },
  ];
}

export async function createOgImageResponse(content: OgImageContent) {
  const { ImageResponse } = await import("next/og");
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");

  const [fonts, posterData] = await Promise.all([
    loadFonts(),
    readFile(join(process.cwd(), POSTER_IMAGE_PATH)),
  ]);

  const posterSrc = `data:image/png;base64,${posterData.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "stretch",
          background: HERO_BACKGROUND,
          display: "flex",
          fontFamily: "Inter",
          height: "100%",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            padding: "56px 48px 56px 64px",
          }}
        >
          <div
            style={{
              color: BRAND_COLOR,
              fontSize: 44,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              lineHeight: 1.1,
              marginBottom: 28,
            }}
          >
            {content.brandName}
          </div>

          {content.headlineLines.map((line) => (
            <div
              key={line}
              style={{
                color: BRAND_COLOR,
                fontSize: 38,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                lineHeight: 1.12,
                marginBottom: 6,
              }}
            >
              {line}.
            </div>
          ))}

          <div
            style={{
              color: "rgba(0, 55, 62, 0.72)",
              fontSize: 22,
              fontWeight: 400,
              lineHeight: 1.35,
              marginTop: 24,
              maxWidth: 520,
            }}
          >
            {content.subtitle}
          </div>
        </div>

        <div
          style={{
            alignItems: "center",
            display: "flex",
            justifyContent: "center",
            padding: "36px 56px 36px 0",
          }}
        >
          <img
            alt={content.alt}
            height={420}
            src={posterSrc}
            style={{
              borderRadius: 20,
              boxShadow: "0 24px 48px rgba(0, 55, 62, 0.18)",
              objectFit: "cover",
            }}
            width={298}
          />
        </div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
      fonts,
    },
  );
}
