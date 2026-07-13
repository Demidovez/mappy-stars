import { ProjectElementType } from "@/server/modules/common/enums";
import { STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";

export function getElementDefaults(type: ProjectElementType): {
  config: Record<string, unknown>;
  name: string;
} {
  switch (type) {
    case ProjectElementType.StarMap:
      return {
        name: "Star map",
        config: {
          ...STAR_MAP_DEFAULTS,
          date: new Date().toISOString().slice(0, 10),
          width: 660,
          mapRingFrames: [],
        },
      };
    case ProjectElementType.Date:
      return {
        name: "Date",
        config: {
          date: new Date().toISOString().slice(0, 10),
          format: "long",
          dateTimeSeparator: "space",
          showDate: true,
          showTime: true,
          color: "#f8fafc",
          fontFamily: "Georgia",
          fontSize: 34,
          fontWeight: 600,
        },
      };
    case ProjectElementType.Divider:
      return {
        name: "Divider",
        config: {
          color: "#000000",
          type: "solid",
          opacity: 100,
          pattern: {
            cornerRadius: 100,
            dashLength: 8,
            gap: 45,
            dotSize: 35,
            lineWeight: 30,
            lineGap: 20,
          },
        },
      };
    case ProjectElementType.CanvasFrame:
      return {
        name: "Canvas frame",
        config: {
          borderRadius: 0,
        },
      };
    case ProjectElementType.Coordinates:
      return {
        name: "Coordinates",
        config: {
          lat: 55.7558,
          lon: 37.6173,
          format: "decimal",
          locationDescription: "",
          useStarMapLocationLabel: false,
          locationSeparator: "newline",
          showCoordinates: true,
          showLocation: true,
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 28,
          align: "center",
        },
      };
    case ProjectElementType.Text:
      return {
        name: "Text",
        config: {
          text: "A day written in the stars",
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 32,
          fontWeight: 400,
          align: "center",
          letterSpacing: 0,
          lineHeight: 1.2,
        },
      };
    case ProjectElementType.Image:
      return {
        name: "Image",
        config: {
          userImageId: "",
          objectFit: "cover",
          objectPosition: "center",
        },
      };

    default: {
      const _exhaustive: never = type;

      throw new Error(`Unhandled element type: ${String(_exhaustive)}`);
    }
  }
}
