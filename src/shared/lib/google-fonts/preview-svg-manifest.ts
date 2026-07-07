import { googleFontFamilySlug } from "./encode-family";

export const GOOGLE_FONT_PREVIEW_MANIFEST_URL = "/google-font-previews/manifest.json";

let manifestSlugs: null | Set<string> = null;
let manifestPromise: null | Promise<Set<string>> = null;

async function loadGoogleFontPreviewManifest(): Promise<Set<string>> {
  if (manifestSlugs) {
    return manifestSlugs;
  }

  manifestPromise ??= fetch(GOOGLE_FONT_PREVIEW_MANIFEST_URL)
    .then(async (response) => {
      if (!response.ok) {
        return [];
      }

      const slugs = (await response.json()) as unknown;

      if (!Array.isArray(slugs)) {
        return [];
      }

      return slugs.filter((slug): slug is string => typeof slug === "string");
    })
    .then((slugs) => new Set(slugs))
    .catch(() => new Set<string>());

  manifestSlugs = await manifestPromise;

  return manifestSlugs;
}

export async function hasGoogleFontPreviewSvg(family: string): Promise<boolean> {
  const slugs = await loadGoogleFontPreviewManifest();

  return slugs.has(googleFontFamilySlug(family));
}

/** @internal Test helper */
export function resetGoogleFontPreviewManifestForTests(): void {
  manifestSlugs = null;
  manifestPromise = null;
}

/** @internal Test helper */
export function setGoogleFontPreviewManifestForTests(slugs: readonly string[]): void {
  manifestSlugs = new Set(slugs);
  manifestPromise = Promise.resolve(manifestSlugs);
}
