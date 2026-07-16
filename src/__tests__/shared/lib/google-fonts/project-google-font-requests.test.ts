import { describe, expect, it } from "vitest";

import { type EditorProject } from "@/entities/project";
import {
  collectGoogleFontFamilies,
  collectGoogleFontRenderRequests,
} from "@/shared/lib/google-fonts/project-google-font-requests";

function createProject(elements: EditorProject["config"]["elements"]): EditorProject {
  return {
    id: "project-1",
    name: "Test",
    updatedAt: "2026-01-01T00:00:00.000Z",
    config: {
      width: 880,
      height: 1056,
      version: 1,
      posterSizePresetId: "a4",
      background: { color: "#000000", imageId: null, imageVisible: true, objectFit: "cover", objectPosition: "center" },
      elements,
    },
  };
}

describe("project-google-font-requests", () => {
  it("collects unique families from text, date, and coordinates layers", () => {
    const project = createProject([
      {
        id: "text-1",
        type: "text",
        name: "Text",
        layerOrder: 0,
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          text: "Hello",
          color: "#fff",
          fontFamily: "Copse",
          fontSize: 32,
          fontWeight: 200,
          align: "center",
        },
      },
      {
        id: "text-2",
        type: "text",
        name: "Text 2",
        layerOrder: 1,
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          text: "World",
          color: "#fff",
          fontFamily: "Copse",
          fontSize: 32,
          fontWeight: 400,
          align: "center",
        },
      },
      {
        id: "date-1",
        type: "date",
        name: "Date",
        layerOrder: 2,
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          date: "2026-01-01",
          format: "long",
          color: "#fff",
          fontFamily: "Roboto",
          fontSize: 24,
          fontWeight: 600,
        },
      },
      {
        id: "coords-1",
        type: "coordinates",
        name: "Coords",
        layerOrder: 3,
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          lat: 0,
          lon: 0,
          color: "#fff",
          fontFamily: "Inter",
          fontSize: 20,
          align: "center",
        },
      },
    ]);

    expect(collectGoogleFontFamilies(project)).toEqual(["Copse", "Roboto", "Inter"]);
    // Copse only ships a 400 weight, so text-1's requested 200 snaps to 400 and
    // dedups with text-2's 400 into a single render request.
    expect(collectGoogleFontRenderRequests(project)).toEqual([
      { family: "Copse", fontWeight: 400 },
      { family: "Roboto", fontWeight: 600 },
      { family: "Inter", fontWeight: 400 },
    ]);
  });
});
