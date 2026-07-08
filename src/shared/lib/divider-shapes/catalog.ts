export const DIVIDER_BUILTIN_SHAPES = [
  {
    aspectRatio: 1280 / 210.83,
    fileName: "floral-scroll-a.svg",
    id: "floral-scroll-a",
    labelKey: "Ornate vine scroll",
  },
  {
    aspectRatio: 1280 / 105.04,
    fileName: "floral-scroll-b.svg",
    id: "floral-scroll-b",
    labelKey: "Center bloom line",
  },
  {
    aspectRatio: 1280 / 101.33,
    fileName: "floral-scroll-c.svg",
    id: "floral-scroll-c",
    labelKey: "Winged flourish",
  },
  {
    aspectRatio: 1280 / 185.33,
    fileName: "floral-scroll-d.svg",
    id: "floral-scroll-d",
    labelKey: "Baroque filigree",
  },
  {
    aspectRatio: 1280 / 56,
    fileName: "floral-scroll-e.svg",
    id: "floral-scroll-e",
    labelKey: "Simple accent line",
  },
  {
    aspectRatio: 1280 / 110,
    fileName: "floral-scroll-f.svg",
    id: "floral-scroll-f",
    labelKey: "Swooping curve ends",
  },
  {
    aspectRatio: 1280 / 260,
    fileName: "floral-scroll-g.svg",
    id: "floral-scroll-g",
    labelKey: "Heart garland scroll",
  },
  {
    aspectRatio: 1280 / 304,
    fileName: "floral-scroll-h.svg",
    id: "floral-scroll-h",
    labelKey: "Grand scrollwork",
  },
] as const;

export type DividerBuiltinShapeId =
  | "floral-scroll-a"
  | "floral-scroll-b"
  | "floral-scroll-c"
  | "floral-scroll-d"
  | "floral-scroll-e"
  | "floral-scroll-f"
  | "floral-scroll-g"
  | "floral-scroll-h";

export type DividerBuiltinShape = {
  readonly aspectRatio: number;
  readonly fileName: string;
  readonly id: DividerBuiltinShapeId;
  readonly labelKey: string;
};

export function isDividerBuiltinShapeId(value: unknown): value is DividerBuiltinShapeId {
  return typeof value === "string" && DIVIDER_BUILTIN_SHAPES.some((shape) => shape.id === value);
}

export function findDividerBuiltinShape(id: string): DividerBuiltinShape | undefined {
  for (const shape of DIVIDER_BUILTIN_SHAPES) {
    if (shape.id === id) {
      return shape;
    }
  }

  return undefined;
}

export function dividerBuiltinShapePublicPath(fileName: string): string {
  return `/divider-shapes/${fileName}`;
}

export const DEFAULT_DIVIDER_BUILTIN_SHAPE_ID: DividerBuiltinShapeId = DIVIDER_BUILTIN_SHAPES[0].id;
