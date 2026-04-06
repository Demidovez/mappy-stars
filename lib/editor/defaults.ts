import { EditorElement, EditorProject, ElementType } from "@/types/editor";

function createId() {
  return crypto.randomUUID();
}

export function createElement(type: ElementType, layerOrder: number): EditorElement {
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
        config: {
          date: today,
          shape: "circle",
          backgroundColor: "#111827",
          starsColor: "#f8fafc",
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

export function createDemoProject(): EditorProject {
  return {
    id: "demo",
    name: "Birthday poster",
    description: "A demo project to explore the editor",
    posterWidth: 900,
    posterHeight: 1200,
    backgroundColor: "#0f172a",
    elements: [
      createElement("star-map", 0),
      createElement("date", 1),
      createElement("divider", 2),
      createElement("text", 3),
    ],
  };
}

export function normalizeElementsOrder(elements: EditorElement[]): EditorElement[] {
  return elements.map((element, index) => ({
    ...element,
    layerOrder: index,
  }));
}
