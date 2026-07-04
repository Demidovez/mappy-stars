import { describe, expect, it } from "vitest";

import {
  buildFaqJsonLdSchema,
  buildNoIndexMetadata,
  buildPrivacyMetadata,
  buildSocialMetadata,
  buildSoftwareApplicationJsonLdSchema,
  formatPageTitle,
} from "@/shared/lib/site-metadata";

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
    const metadata = buildNoIndexMetadata("Editor", "Description", "/projects/demo");

    expect(metadata.title).toEqual({ absolute: "Editor | Mappy Stars" });
    expect(metadata.openGraph?.title).toBe("Editor | Mappy Stars");
  });
});

describe("buildSocialMetadata", () => {
  it("does not emit hreflang alternates for a single shared URL", () => {
    const metadata = buildSocialMetadata({
      title: "Test",
      description: "Description",
      path: "/",
    });

    expect(metadata.alternates).toEqual({
      canonical: "https://mappy-stars.shoomit.com/",
    });
  });

  it("includes default Open Graph and Twitter images", () => {
    const metadata = buildPrivacyMetadata();

    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://mappy-stars.shoomit.com/opengraph-image/default",
        width: 1200,
        height: 630,
        alt: "Illustration of a smiling person under a star map, remembering a happy moment with a loved one",
        type: "image/png",
      },
    ]);
    expect(metadata.twitter?.images).toEqual(["https://mappy-stars.shoomit.com/opengraph-image/default"]);
  });
});

describe("buildFaqJsonLdSchema", () => {
  it("maps all FAQ items into FAQPage schema", () => {
    const schema = buildFaqJsonLdSchema();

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
    const schema = buildSoftwareApplicationJsonLdSchema();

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
