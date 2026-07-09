import type { FrameSliceInsets } from "./slice-insets";

export const FRAME_BUILTIN_SHAPES = [
  {
    fileName: "simple-border-a.svg",
    id: "simple-border-a",
    labelKey: "Simple border",
    slice: { top: 100, right: 100, bottom: 100, left: 100 },
    sourceSize: { height: 400, width: 400 },
  },
  {
    fileName: "double-line-a.svg",
    id: "double-line-a",
    labelKey: "Double line",
    slice: { top: 100, right: 100, bottom: 100, left: 100 },
    sourceSize: { height: 400, width: 400 },
  },
  {
    fileName: "ornate-corner-a.svg",
    id: "ornate-corner-a",
    labelKey: "Ornate corners",
    slice: { top: 120, right: 120, bottom: 120, left: 120 },
    sourceSize: { height: 400, width: 400 },
  },
  {
    fileName: "vintage-scroll-a.svg",
    id: "vintage-scroll-a",
    labelKey: "Vintage scroll",
    slice: { top: 110, right: 110, bottom: 110, left: 110 },
    sourceSize: { height: 400, width: 400 },
  },
  {
    fileName: "classic-thin-a.svg",
    id: "classic-thin-a",
    labelKey: "Classic thin",
    slice: { top: 80, right: 80, bottom: 80, left: 80 },
    sourceSize: { height: 400, width: 400 },
  },
] as const;

export type FrameBuiltinShapeId =
  | "classic-thin-a"
  | "double-line-a"
  | "ornate-corner-a"
  | "simple-border-a"
  | "vintage-scroll-a";

export type FrameBuiltinShape = {
  readonly fileName: string;
  readonly id: FrameBuiltinShapeId;
  readonly labelKey: string;
  readonly slice: FrameSliceInsets;
  readonly sourceSize: { readonly height: number; readonly width: number };
};

export function isFrameBuiltinShapeId(value: unknown): value is FrameBuiltinShapeId {
  return typeof value === "string" && FRAME_BUILTIN_SHAPES.some((shape) => shape.id === value);
}

export function findFrameBuiltinShape(id: string): FrameBuiltinShape | undefined {
  for (const shape of FRAME_BUILTIN_SHAPES) {
    if (shape.id === id) {
      return shape;
    }
  }

  return undefined;
}

export function frameBuiltinShapePublicPath(fileName: string): string {
  return `/frame-shapes/${fileName}`;
}

export const DEFAULT_FRAME_BUILTIN_SHAPE_ID: FrameBuiltinShapeId = FRAME_BUILTIN_SHAPES[0].id;
