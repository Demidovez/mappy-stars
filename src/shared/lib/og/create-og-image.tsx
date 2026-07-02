import { ImageResponse } from "next/og";

import { CONSTELLATION_3_DATA_URI } from "@/shared/lib/og/constellation-data-uris";
import { HAPPY_MOMENT_DATA_URI } from "@/shared/lib/og/happy-moment-data-uri";
import { OG_IMAGE_SIZE } from "@/shared/lib/og/og-image-constants";
import { type OgImageContent } from "@/shared/lib/og/og-image-content";

export { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE } from "@/shared/lib/og/og-image-constants";
export { buildOgImageContent, type OgImageContent } from "@/shared/lib/og/og-image-content";

const CREAM = "#f7f6f4";
const BRAND_COLOR = "#00373e";

async function loadGolosFont(weight: 400 | 600 | 700): Promise<ArrayBuffer | null> {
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
  const [fontRegular, fontSemibold, fontBold] = await Promise.all([
    loadGolosFont(400),
    loadGolosFont(600),
    loadGolosFont(700),
  ]);

  const fonts = [];

  if (fontRegular) {
    fonts.push({ name: "Golos Text", data: fontRegular, weight: 400 as const, style: "normal" as const });
  }

  if (fontSemibold) {
    fonts.push({ name: "Golos Text", data: fontSemibold, weight: 600 as const, style: "normal" as const });
  }

  if (fontBold) {
    fonts.push({ name: "Golos Text", data: fontBold, weight: 700 as const, style: "normal" as const });
  }

  return fonts;
}

export async function createOgImageResponse(content: OgImageContent) {
  const fonts = await loadFonts();

  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: CREAM,
        display: "flex",
        fontFamily: "Golos Text",
        gap: 48,
        height: "100%",
        padding: "40px 56px",
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "flex-end",
          background: BRAND_COLOR,
          borderRadius: 48,
          display: "flex",
          flexShrink: 0,
          height: 550,
          justifyContent: "center",
          overflow: "hidden",
          width: 480,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          height={480}
          src={HAPPY_MOMENT_DATA_URI}
          style={{
            marginBottom: 0,
            objectFit: "contain",
          }}
          width={420}
        />
      </div>

      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
          minWidth: 0,
        }}
      >
        <div
          style={{
            color: BRAND_COLOR,
            display: "flex",
            fontSize: 14,
            fontWeight: 500,
            letterSpacing: "0.5px",
            marginBottom: 16,
            textTransform: "uppercase",
          }}
        >
          {content.eyebrow}
        </div>

        <div
          style={{
            color: BRAND_COLOR,
            display: "flex",
            fontSize: 44,
            fontWeight: 700,
            letterSpacing: "0.5px",
            lineHeight: 1.12,
            marginBottom: 20,
          }}
        >
          {content.title}
        </div>

        <div
          style={{
            color: BRAND_COLOR,
            display: "flex",
            fontSize: 18,
            fontWeight: 400,
            letterSpacing: "0.5px",
            lineHeight: 1.45,
            marginBottom: 28,
            maxWidth: 560,
          }}
        >
          {`${content.bodyBefore}${content.bodyEmphasis}${content.bodyAfter}`}
        </div>

        <div
          style={{
            alignItems: "center",
            display: "flex",
            gap: 20,
          }}
        >
          <div
            style={{
              alignItems: "center",
              alignSelf: "flex-start",
              background: BRAND_COLOR,
              borderRadius: 100,
              color: "#ffffff",
              display: "flex",
              flexShrink: 0,
              fontSize: 18,
              fontWeight: 600,
              height: 48,
              justifyContent: "center",
              letterSpacing: "0.5px",
              padding: "0 36px",
            }}
          >
            {content.cta}
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            height={56}
            src={CONSTELLATION_3_DATA_URI}
            style={{
              flexShrink: 0,
              height: 56,
              width: 56,
            }}
            width={56}
          />
        </div>
      </div>
    </div>,
    {
      ...OG_IMAGE_SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
    },
  );
}
