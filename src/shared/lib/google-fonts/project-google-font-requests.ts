import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";

import type { ProjectConfig } from "@/entities/project/types";

export type GoogleFontRenderRequest = {
  family: string;
  fontWeight: number;
};

function buildGoogleFontRenderRequestKey(family: string, fontWeight: number): string {
  return `${family}\0${fontWeight}`;
}

export function collectGoogleFontFamilies(project: { config: ProjectConfig }): string[] {
  const seen = new Set<string>();
  const families: string[] = [];

  for (const element of project.config.elements) {
    if (element.type !== "text" && element.type !== "date" && element.type !== "coordinates") {
      continue;
    }

    const family = element.config.fontFamily.trim();

    if (!family || seen.has(family)) {
      continue;
    }

    seen.add(family);
    families.push(family);
  }

  return families;
}

export function collectGoogleFontRenderRequests(project: { config: ProjectConfig }): GoogleFontRenderRequest[] {
  const seen = new Set<string>();
  const requests: GoogleFontRenderRequest[] = [];

  for (const element of project.config.elements) {
    if (element.type !== "text" && element.type !== "date" && element.type !== "coordinates") {
      continue;
    }

    const family = element.config.fontFamily.trim();

    if (!family) {
      continue;
    }

    const rawWeight = element.type === "coordinates" ? 400 : (element.config.fontWeight ?? 400);
    const fontWeight = snapGoogleFontWeight(family, rawWeight);
    const requestKey = buildGoogleFontRenderRequestKey(family, fontWeight);

    if (seen.has(requestKey)) {
      continue;
    }

    seen.add(requestKey);
    requests.push({ family, fontWeight });
  }

  return requests;
}
