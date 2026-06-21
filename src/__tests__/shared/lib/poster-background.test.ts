import { describe, expect, it } from "vitest";

import {
  defaultImageRasterConfig,
  defaultPosterBackgroundFields,
  posterBackgroundCssObjectPosition,
} from "@/shared/lib/poster-background";

describe("posterBackgroundCssObjectPosition", () => {
  it("maps center to 'center center'", () => {
    expect(posterBackgroundCssObjectPosition("center")).toBe("center center");
  });

  it("maps top to 'center top'", () => {
    expect(posterBackgroundCssObjectPosition("top")).toBe("center top");
  });

  it("maps bottom to 'center bottom'", () => {
    expect(posterBackgroundCssObjectPosition("bottom")).toBe("center bottom");
  });

  it("maps left to 'left center'", () => {
    expect(posterBackgroundCssObjectPosition("left")).toBe("left center");
  });

  it("maps right to 'right center'", () => {
    expect(posterBackgroundCssObjectPosition("right")).toBe("right center");
  });

  it("maps topLeft to 'left top'", () => {
    expect(posterBackgroundCssObjectPosition("topLeft")).toBe("left top");
  });

  it("maps topRight to 'right top'", () => {
    expect(posterBackgroundCssObjectPosition("topRight")).toBe("right top");
  });

  it("maps bottomLeft to 'left bottom'", () => {
    expect(posterBackgroundCssObjectPosition("bottomLeft")).toBe("left bottom");
  });

  it("maps bottomRight to 'right bottom'", () => {
    expect(posterBackgroundCssObjectPosition("bottomRight")).toBe("right bottom");
  });
});

describe("defaultPosterBackgroundFields", () => {
  it("returns default values", () => {
    const defaults = defaultPosterBackgroundFields();

    expect(defaults.posterBackgroundUserImageId).toBeNull();
    expect(defaults.posterBackgroundObjectFit).toBe("cover");
    expect(defaults.posterBackgroundObjectPosition).toBe("center");
    expect(defaults.posterBackgroundImageVisible).toBe(true);
  });
});

describe("defaultImageRasterConfig", () => {
  it("returns default values", () => {
    const defaults = defaultImageRasterConfig();

    expect(defaults.objectFit).toBe("cover");
    expect(defaults.objectPosition).toBe("center");
  });
});
