import createDOMPurify from "dompurify";
import { JSDOM } from "jsdom";

// One reusable jsdom window for the sanitizer (jsdom is already a server dependency
// used by the star-map renderer). DOMPurify needs a DOM to parse and clean markup.
const purifier = createDOMPurify(new JSDOM("").window);

/**
 * Server-side SVG sanitization (stored-XSS defense — see M2). Strips `<script>`, event
 * handlers (`onload`, …), `<foreignObject>`, and other active/HTML content while keeping
 * the visual SVG intact, so uploaded SVGs are safe to store and serve. SVG is NOT banned.
 *
 * Returns the sanitized bytes, or `null` if the input has no usable `<svg>` root after
 * cleaning (treated by the caller as an unsupported/invalid upload).
 */
export function sanitizeSvgBuffer(buffer: Buffer): Buffer | null {
  const clean = purifier.sanitize(buffer.toString("utf8"), {
    USE_PROFILES: { svg: true, svgFilters: true },
  });

  if (!clean.toLowerCase().includes("<svg")) {
    return null;
  }

  return Buffer.from(clean, "utf8");
}
