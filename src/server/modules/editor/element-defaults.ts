import { ProjectElementType } from "@/server/modules/common/enums";

export function getElementDefaults(type: ProjectElementType): {
  config: Record<string, unknown>;
  name: string;
} {
  switch (type) {
    case ProjectElementType.StarMap:
      return {
        name: "Star map",
        config: {
          date: new Date().toISOString().slice(0, 10),
          time: "21:00:00",
          lat: 55.7558,
          lon: 37.6173,
          lang: "ru",
          showEquatorialLine: false,
          showGalacticPlane: false,
          showEclipticLine: false,
          showSupergalacticPlane: false,
          showMilkyWay: true,
          showGrid: true,
          showPlanets: true,
          showStars: true,
          showStarNames: true,
          showPlanetNames: true,
          showDSOs: true,
          showDSONames: true,
          showConstellationLines: true,
          showConstellationNames: true,
          showConstellationBoundaries: false,
          shape: "circle",
          useSpectralColors: false,
          timezone: 3,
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
          lineStyle: "solid",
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
          align: "center",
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
