import { type SQL } from "drizzle-orm";

import { db } from "@/server/db";
import { projectElements } from "@/server/db/schema";

import type { ProjectWithElements } from "./types";
import type { NormalizedElement } from "@/server/modules/editor/types";

export async function loadProject(where: SQL): Promise<null | ProjectWithElements> {
  const row = await db.query.projects.findFirst({
    where,
    with: { elements: true },
  });

  return (row as ProjectWithElements | undefined) ?? null;
}

export async function insertElements(projectId: string, elements: NormalizedElement[]): Promise<void> {
  if (elements.length === 0) {
    return;
  }

  await db.insert(projectElements).values(
    elements.map((e) => ({
      id: e.id,
      projectId,
      type: e.type,
      name: e.name,
      layerOrder: e.layerOrder,
      x: e.x,
      y: e.y,
      width: e.width,
      height: e.height,
      rotation: e.rotation,
      locked: e.locked,
      visible: e.visible,
      config: e.config,
    })),
  );
}
