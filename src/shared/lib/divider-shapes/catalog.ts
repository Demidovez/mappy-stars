import type { TranslationKey } from "@/shared/lib/i18n/dictionaries";

export const DIVIDER_BUILTIN_SHAPES = [
  {
    aspectRatio: 1280 / 210.83,
    fileName: "floral-scroll-a.svg",
    id: "floral-scroll-a",
    labelKey: "dividerShapeFloralScrollA" satisfies TranslationKey,
  },
  {
    aspectRatio: 1280 / 105.04,
    fileName: "floral-scroll-b.svg",
    id: "floral-scroll-b",
    labelKey: "dividerShapeFloralScrollB" satisfies TranslationKey,
  },
] as const;

export type DividerBuiltinShapeId = (typeof DIVIDER_BUILTIN_SHAPES)[number]["id"];

export function isDividerBuiltinShapeId(value: unknown): value is DividerBuiltinShapeId {
  return typeof value === "string" && DIVIDER_BUILTIN_SHAPES.some((shape) => shape.id === value);
}

export function findDividerBuiltinShape(id: string) {
  return DIVIDER_BUILTIN_SHAPES.find((shape) => shape.id === id);
}

export function dividerBuiltinShapePublicPath(fileName: string): string {
  return `/divider-shapes/${fileName}`;
}

export const DEFAULT_DIVIDER_BUILTIN_SHAPE_ID: DividerBuiltinShapeId = DIVIDER_BUILTIN_SHAPES[0].id;
