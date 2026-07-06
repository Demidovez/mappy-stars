import { type EditorProject } from "@/entities/project";

export type GoogleFontRenderRequest = {
  family: string;
  fontWeight: number;
};

function buildGoogleFontRenderRequestKey(family: string, fontWeight: number): string {
  return `${family}\0${fontWeight}`;
}

export function collectGoogleFontFamilies(project: EditorProject): string[] {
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

export function collectGoogleFontRenderRequests(project: EditorProject): GoogleFontRenderRequest[] {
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

    const fontWeight = element.type === "coordinates" ? 400 : (element.config.fontWeight ?? 400);
    const requestKey = buildGoogleFontRenderRequestKey(family, fontWeight);

    if (seen.has(requestKey)) {
      continue;
    }

    seen.add(requestKey);
    requests.push({ family, fontWeight });
  }

  return requests;
}
