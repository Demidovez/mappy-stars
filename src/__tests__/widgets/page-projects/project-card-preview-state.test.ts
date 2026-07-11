import { describe, expect, it } from "vitest";

import { resolveProjectCardPreviewState } from "@/widgets/page-projects/project-card-preview-state";

describe("resolveProjectCardPreviewState", () => {
  it("shows the image when a preview url is available", () => {
    expect(
      resolveProjectCardPreviewState({
        previewUrl: "blob:preview",
        previewLoading: false,
        previewFailed: false,
      }),
    ).toBe("image");
  });

  it("shows the skeleton while a preview is loading", () => {
    expect(
      resolveProjectCardPreviewState({
        previewLoading: true,
        previewFailed: false,
      }),
    ).toBe("skeleton");
  });

  it("shows the skeleton before a failed fetch is reported", () => {
    expect(
      resolveProjectCardPreviewState({
        previewLoading: false,
        previewFailed: false,
      }),
    ).toBe("skeleton");
  });

  it("shows the placeholder only after a preview fetch fails", () => {
    expect(
      resolveProjectCardPreviewState({
        previewLoading: false,
        previewFailed: true,
      }),
    ).toBe("placeholder");
  });
});
