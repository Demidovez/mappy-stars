import { formatCoordinatesInline } from "@/shared/lib/format-coordinates";
import { formatStarMapDisplayDate } from "@/shared/lib/format-star-map-display";

import type { ProjectSummary } from "@/shared/api";

const STAR_MAP_NOT_CONFIGURED_LABEL = "Not configured";
const STAR_MAP_DATE_NOT_CONFIGURED_LABEL = "Date not configured";
const STAR_MAP_LOCATION_NOT_CONFIGURED_LABEL = "Location not configured";

export type ProjectCardStarMapLine = {
  isFullyUnconfigured: boolean;
  locationLabel: null | string;
  primaryLabel: string;
};

export function getProjectCardStarMapLine(
  project: Pick<ProjectSummary, "starMapDate" | "starMapLat" | "starMapLon">,
): ProjectCardStarMapLine {
  const hasDate = Boolean(project.starMapDate);
  const hasLocation = project.starMapLat !== null && project.starMapLon !== null;

  if (!hasDate && !hasLocation) {
    return {
      primaryLabel: STAR_MAP_NOT_CONFIGURED_LABEL,
      locationLabel: null,
      isFullyUnconfigured: true,
    };
  }

  const primaryLabel = project.starMapDate
    ? formatStarMapDisplayDate(project.starMapDate)
    : STAR_MAP_DATE_NOT_CONFIGURED_LABEL;

  const locationLabel =
    project.starMapLat !== null && project.starMapLon !== null
      ? formatCoordinatesInline(project.starMapLat, project.starMapLon)
      : STAR_MAP_LOCATION_NOT_CONFIGURED_LABEL;

  return {
    primaryLabel,
    locationLabel,
    isFullyUnconfigured: false,
  };
}
