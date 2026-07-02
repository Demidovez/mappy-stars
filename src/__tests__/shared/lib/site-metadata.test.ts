import { describe, expect, it } from "vitest";

import { parseAcceptLanguageHeader, resolveMetadataLocale } from "@/shared/lib/i18n/locale-preference";
import { translateKey } from "@/shared/lib/i18n/translate";
import {
  buildFaqJsonLdSchema,
  buildHowToJsonLdSchema,
  buildNoIndexMetadata,
  buildPrivacyMetadata,
  buildSocialMetadata,
  buildSoftwareApplicationJsonLdSchema,
  formatPageTitle,
} from "@/shared/lib/site-metadata";

describe("parseAcceptLanguageHeader", () => {
  it("prefers the highest-q locale code", () => {
    expect(parseAcceptLanguageHeader("en-US;q=0.8,ru;q=0.9")).toBe("ru");
  });

  it("returns null when no supported locale is present", () => {
    expect(parseAcceptLanguageHeader("de-DE,de;q=0.9")).toBeNull();
  });
});

describe("resolveMetadataLocale", () => {
  it("prefers the locale cookie over Accept-Language", () => {
    expect(
      resolveMetadataLocale({
        cookieValue: "ru",
        acceptLanguage: "en-US,en;q=0.9",
      }),
    ).toBe("ru");
  });

  it("falls back to Accept-Language when the cookie is absent", () => {
    expect(
      resolveMetadataLocale({
        acceptLanguage: "ru-RU,ru;q=0.9,en;q=0.8",
      }),
    ).toBe("ru");
  });
});

describe("formatPageTitle", () => {
  it("appends the site name to a page segment", () => {
    expect(formatPageTitle("Editor")).toBe("Editor | Mappy Stars");
  });

  it("returns only the site name for blank segments", () => {
    expect(formatPageTitle("   ")).toBe("Mappy Stars");
  });
});

describe("buildNoIndexMetadata", () => {
  it("uses an absolute branded document title", () => {
    const metadata = buildNoIndexMetadata("en", "Editor", "Description", "/projects/demo");

    expect(metadata.title).toEqual({ absolute: "Editor | Mappy Stars" });
    expect(metadata.openGraph?.title).toBe("Editor | Mappy Stars");
  });
});

describe("buildSocialMetadata", () => {
  it("does not emit hreflang alternates for a single shared URL", () => {
    const metadata = buildSocialMetadata({
      locale: "en",
      title: "Test",
      description: "Description",
      path: "/",
    });

    expect(metadata.alternates).toEqual({
      canonical: "https://mappy-stars.shoomit.com/",
    });
  });

  it("includes default Open Graph and Twitter images", () => {
    const metadata = buildPrivacyMetadata("en");

    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://mappy-stars.shoomit.com/opengraph-image/default",
        width: 1200,
        height: 630,
        alt: translateKey("en", "homeAboutIllustrationAlt"),
        type: "image/png",
      },
    ]);
    expect(metadata.twitter?.images).toEqual(["https://mappy-stars.shoomit.com/opengraph-image/default"]);
  });
});

describe("buildFaqJsonLdSchema", () => {
  it("maps all FAQ items into FAQPage schema", () => {
    const schema = buildFaqJsonLdSchema("en");

    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity).toHaveLength(7);

    const firstEntity = schema.mainEntity[0];

    if (!firstEntity) {
      throw new Error("expected FAQ schema to include a first entity");
    }

    expect(firstEntity).toMatchObject({
      "@type": "Question",
      acceptedAnswer: {
        "@type": "Answer",
      },
    });
    expect(typeof firstEntity.name).toBe("string");
    expect(firstEntity.name.length).toBeGreaterThan(0);
    expect(typeof firstEntity.acceptedAnswer.text).toBe("string");
    expect(firstEntity.acceptedAnswer.text.length).toBeGreaterThan(0);
  });
});

describe("buildSoftwareApplicationJsonLdSchema", () => {
  it("includes free and plus offers with USD pricing", () => {
    const schema = buildSoftwareApplicationJsonLdSchema("en");

    expect(schema["@type"]).toBe("SoftwareApplication");
    expect(schema.offers).toHaveLength(3);
    expect(schema.offers[0]).toMatchObject({
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    });
    expect(schema.offers[1]).toMatchObject({
      "@type": "Offer",
      price: "14",
      priceCurrency: "USD",
    });
  });
});

describe("buildHowToJsonLdSchema", () => {
  it("describes the poster creation flow in ordered steps", () => {
    const schema = buildHowToJsonLdSchema("en");

    expect(schema["@type"]).toBe("HowTo");
    expect(schema.step).toHaveLength(3);

    const firstStep = schema.step[0];

    if (!firstStep) {
      throw new Error("expected HowTo schema to include a first step");
    }

    expect(firstStep).toMatchObject({
      "@type": "HowToStep",
      position: 1,
    });
    expect(typeof firstStep.name).toBe("string");
    expect(firstStep.name.length).toBeGreaterThan(0);
    expect(typeof firstStep.text).toBe("string");
    expect(firstStep.text.length).toBeGreaterThan(0);
  });
});
