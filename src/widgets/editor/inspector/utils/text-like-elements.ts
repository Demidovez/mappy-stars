import type { CoordinatesElement, DateElement, EditorElement, TextElement } from "@/entities/project";

export const TEXT_LIKE_ELEMENT_TYPES = new Set<EditorElement["type"]>(["coordinates", "date", "text"]);

export type TextLikeElement = CoordinatesElement | DateElement | TextElement;

export function isTextLikeElement(element: EditorElement): element is TextLikeElement {
  return TEXT_LIKE_ELEMENT_TYPES.has(element.type);
}

/** True when every selected layer shares typography fields (Text, Date, Coordinates). */
export function isTextLikeSelection(elements: readonly EditorElement[]): elements is readonly TextLikeElement[] {
  return elements.length > 0 && elements.every(isTextLikeElement);
}
