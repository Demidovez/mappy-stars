import { createHash } from "node:crypto";

import type { ProjectRow } from "./types";

/**
 * Stable fingerprint of the render-relevant project state.
 *
 * The exported poster is a pure function of `project.config`: the renderer reads
 * nothing else that affects the produced pixels (`project.name` only labels the
 * download file). Keying the export cache on this signature — instead of the
 * project's `updatedAt` mtime — means a non-visual save (e.g. re-baking the
 * star-map raster, or any write that leaves `config` byte-identical) no longer
 * forces a paid re-export: same config → same signature → the already-paid
 * artifact stays reusable.
 *
 * `JSON.stringify` is deterministic for a given object here because `config` is
 * round-tripped from its stored JSON string and never mutated server-side before
 * render, so re-serialization preserves key order. This mirrors the existing
 * config-hash caches (`hashStarMapGeometry`, the star-map preview ETag).
 */
export function computeProjectContentSignature(project: ProjectRow): string {
  return createHash("sha256").update(JSON.stringify(project.config)).digest("hex");
}
