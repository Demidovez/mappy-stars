import { describe, expect, it } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import {
  buildProjectConfigFromTemplate,
  cloneElementsWithNewIds,
  sanitizeTemplateConfigForNewOwner,
  snapshotProjectConfig,
} from "@/server/modules/project-templates/template-config";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-pattern";

describe("snapshotProjectConfig", () => {
  it("returns a deep copy that does not mutate the source", () => {
    const source = createDefaultProjectConfig();

    source.background.color = "#112233";

    const snapshot = snapshotProjectConfig(source);

    snapshot.background.color = "#ffffff";

    expect(source.background.color).toBe("#112233");
    expect(snapshot.background.color).toBe("#ffffff");
  });
});

describe("sanitizeTemplateConfigForNewOwner", () => {
  it("clears poster background and image element user references", () => {
    const config = createDefaultProjectConfig();

    config.background.imageId = "image-123";
    config.elements.push({
      id: "image-1",
      type: "image",
      name: "Image",
      layerOrder: 10,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      locked: false,
      visible: true,
      config: {
        userImageId: "gallery-1",
        objectFit: "cover",
        objectPosition: "center",
      },
    });

    const sanitized = sanitizeTemplateConfigForNewOwner(config);
    const imageElement = sanitized.elements.find((element) => element.type === "image");

    expect(sanitized.background.imageId).toBeNull();
    expect((imageElement?.config as { userImageId?: string }).userImageId).toBe("");
  });

  it("replaces divider user custom shapes with the default builtin shape", () => {
    const config = createDefaultProjectConfig();

    config.elements.push({
      id: "divider-1",
      type: "divider",
      name: "Divider",
      layerOrder: 11,
      x: 0,
      y: 0,
      width: 200,
      height: 40,
      rotation: 0,
      locked: false,
      visible: true,
      config: {
        color: "#000000",
        customShape: { kind: "user", userImageId: "gallery-2" },
        type: "custom-shape",
        pattern: DEFAULT_DIVIDER_PATTERN,
        opacity: 100,
      },
    });

    const sanitized = sanitizeTemplateConfigForNewOwner(config);

    const dividerElement = sanitized.elements.find(
      (element) =>
        element.type === "divider" &&
        (element.config as { customShape?: { kind?: string } }).customShape?.kind === "builtin",
    );

    const dividerConfig = dividerElement?.config as { customShape?: { builtinId?: string; kind?: string } };

    expect(dividerConfig.customShape?.kind).toBe("builtin");
    expect(dividerConfig.customShape?.builtinId).toBeTruthy();
  });
});

describe("buildProjectConfigFromTemplate", () => {
  it("clones elements with new ids", () => {
    const config = createDefaultProjectConfig();
    const originalId = config.elements[0]?.id ?? "";
    const built = buildProjectConfigFromTemplate(config);

    expect(built.elements[0]?.id).not.toBe(originalId);
    expect(built.elements).toHaveLength(config.elements.length);
  });
});

describe("cloneElementsWithNewIds", () => {
  it("assigns unique ids", () => {
    const config = createDefaultProjectConfig();
    const cloned = cloneElementsWithNewIds(config.elements);
    const ids = new Set(cloned.map((element) => element.id));

    expect(ids.size).toBe(cloned.length);
  });
});
