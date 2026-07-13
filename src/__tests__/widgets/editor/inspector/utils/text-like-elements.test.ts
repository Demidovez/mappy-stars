import { describe, expect, it } from "vitest";

import { isTextLikeElement, isTextLikeSelection } from "@/widgets/editor/inspector/utils/text-like-elements";

import type { EditorElement } from "@/entities/project";

function element(type: EditorElement["type"], id: string): EditorElement {
  return { id, type } as EditorElement;
}

describe("text-like-elements", () => {
  it("recognizes text, date, and coordinates as text-like", () => {
    expect(isTextLikeElement(element("text", "a"))).toBe(true);
    expect(isTextLikeElement(element("date", "b"))).toBe(true);
    expect(isTextLikeElement(element("coordinates", "c"))).toBe(true);
  });

  it("rejects non text-like layer types", () => {
    expect(isTextLikeElement(element("star-map", "a"))).toBe(false);
    expect(isTextLikeElement(element("image", "b"))).toBe(false);
  });

  it("detects mixed text-like multi-selection", () => {
    expect(isTextLikeSelection([element("text", "a"), element("date", "b")])).toBe(true);
    expect(isTextLikeSelection([element("coordinates", "a"), element("text", "b")])).toBe(true);
  });

  it("rejects selections that include other layer types", () => {
    expect(isTextLikeSelection([element("text", "a"), element("star-map", "b")])).toBe(false);
    expect(isTextLikeSelection([])).toBe(false);
  });
});
