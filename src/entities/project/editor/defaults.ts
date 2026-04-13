import { type EditorElement, type ElementType } from "../types";

function createId() {
  return crypto.randomUUID();
}

export function createElement(
  type: ElementType,
  layerOrder: number,
  posterBackgroundColor?: string,
): EditorElement {
  const today = new Date().toISOString().slice(0, 10);

  switch (type) {
    case "star-map":
      return {
        id: createId(),
        type,
        name: "Star map",
        layerOrder,
        x: 120,
        y: 120,
        width: 660,
        height: 480,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          backgroundColor: posterBackgroundColor ?? "#111827",
          starColor: "#f8fafc",
          date: today,
          time: "00:00:00",
          lat: 55.7558,
          lon: 37.6173,
          lang: "en",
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
          showDSOs: false,
          showDSONames: false,
          showConstellationLines: true,
          showConstellationNames: true,
          showConstellationBoundaries: false,
          width: 660,
          shape: "circle",
          useSpectralColors: false,
          timezone: 3,
        },
      };
    case "date":
      return {
        id: createId(),
        type,
        name: "Date",
        layerOrder,
        x: 220,
        y: 650,
        width: 460,
        height: 60,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          date: today,
          format: "long",
          color: "#f8fafc",
          fontFamily: "Georgia",
          fontSize: 34,
          fontWeight: 600,
        },
      };
    case "divider":
      return {
        id: createId(),
        type,
        name: "Divider",
        layerOrder,
        x: 280,
        y: 745,
        width: 340,
        height: 6,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          color: "#94a3b8",
          thickness: 6,
        },
      };
    case "text":
    default:
      return {
        id: createId(),
        type: "text",
        name: "Text",
        layerOrder,
        x: 160,
        y: 795,
        width: 580,
        height: 120,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          text: "A day written in the stars",
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 32,
          align: "center",
        },
      };
  }
}

export function normalizeElementsOrder(
  elements: EditorElement[],
): EditorElement[] {
  return elements.map((element, index) => ({
    ...element,
    layerOrder: index,
  }));
}
