import { type EditorElement } from "@/entities/project";

import { selectionChromePadForElement } from "./layer-style";

export type PosterBounds = {
  bottom: number;
  left: number;
  right: number;
  top: number;
};

/** Poster-space axis-aligned bounds for selection reveal (rotation + selection chrome pad). */
export function selectionBoundsInPoster(element: EditorElement): PosterBounds {
  const { padX, padY } = selectionChromePadForElement(element);
  const width = element.width + 2 * padX;
  const height = element.height + 2 * padY;
  const centerX = element.x + element.width / 2;
  const centerY = element.y + element.height / 2;
  const halfW = width / 2;
  const halfH = height / 2;
  const theta = (element.rotation * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  const localCorners: ReadonlyArray<readonly [number, number]> = [
    [-halfW, -halfH],
    [halfW, -halfH],
    [halfW, halfH],
    [-halfW, halfH],
  ];

  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (const [localX, localY] of localCorners) {
    const x = centerX + localX * cos - localY * sin;
    const y = centerY + localX * sin + localY * cos;

    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }

  return { bottom, left, right, top };
}
