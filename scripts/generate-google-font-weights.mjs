import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const FAMILIES_JSON_PATH = path.join(ROOT_DIR, "src/shared/data/google-font-families.json");
const OUTPUT_PATH = path.join(ROOT_DIR, "src/shared/data/google-font-weights.json");
const METADATA_URL = "https://fonts.google.com/metadata/fonts";

function extractSupportedWeights(fontMetadata) {
  const wghtAxis = fontMetadata.axes?.find((axis) => axis.tag === "wght");

  if (wghtAxis) {
    const weights = [];

    for (let weight = 100; weight <= 900; weight += 100) {
      if (weight >= wghtAxis.min && weight <= wghtAxis.max) {
        weights.push(weight);
      }
    }

    if (weights.length > 0) {
      return weights;
    }
  }

  const staticWeights = [
    ...new Set(
      Object.keys(fontMetadata.fonts ?? {})
        .map((key) => key.replace(/i$/, ""))
        .filter((key) => /^\d+$/.test(key))
        .map(Number),
    ),
  ].sort((left, right) => left - right);

  return staticWeights.length > 0 ? staticWeights : [400];
}

async function main() {
  const familiesJson = JSON.parse(await fs.readFile(FAMILIES_JSON_PATH, "utf8"));
  const catalogFamilies = new Set(familiesJson.fonts);

  const response = await fetch(METADATA_URL);

  if (!response.ok) {
    throw new Error(`Failed to fetch Google Fonts metadata: ${response.status}`);
  }

  const metadata = JSON.parse(await response.text());
  const weightsByFamily = {};
  let missingFamilies = 0;

  for (const fontMetadata of metadata.familyMetadataList) {
    if (!catalogFamilies.has(fontMetadata.family)) {
      continue;
    }

    weightsByFamily[fontMetadata.family] = extractSupportedWeights(fontMetadata);
  }

  for (const family of catalogFamilies) {
    if (!weightsByFamily[family]) {
      weightsByFamily[family] = [400];
      missingFamilies += 1;
    }
  }

  const output = {
    generatedAt: new Date().toISOString(),
    weights: weightsByFamily,
  };

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`);

  console.log(`Wrote ${Object.keys(weightsByFamily).length} families to ${OUTPUT_PATH}`);

  if (missingFamilies > 0) {
    console.warn(`Used fallback [400] for ${missingFamilies} catalog families missing from metadata`);
  }
}

await main();
