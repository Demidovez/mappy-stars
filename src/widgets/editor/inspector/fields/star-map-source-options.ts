import { formatCoordinatesInline } from "@/shared/lib/format-coordinates";
import { formatStarMapDateTime } from "@/shared/lib/star-map-data-source";

import type { StarMapElement } from "@/entities/project";

export const NO_STAR_MAP_VALUE = "__no_star_map__";

export type StarMapSourceOption = {
  label: string;
  value: string;
  description?: string;
};

export function starMapSourceOptions(starMapElements: readonly StarMapElement[]): StarMapSourceOption[] {
  if (starMapElements.length === 0) {
    return [{ value: NO_STAR_MAP_VALUE, label: "No Star maps" }];
  }

  return starMapElements.map((starMap) => ({
    value: starMap.id,
    label: starMap.name,
    description: `${formatStarMapDateTime(starMap.config.date, "numeric", starMap.config.time)} · ${formatCoordinatesInline(starMap.config.lat, starMap.config.lon)}`,
  }));
}
