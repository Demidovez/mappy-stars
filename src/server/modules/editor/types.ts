import type { ProjectElementType } from "@/server/modules/common/enums";

/** Input element from the client (mirrors the old ProjectElementInputDto). */
export interface ProjectElementInput {
  id?: string;
  type: ProjectElementType;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  locked?: boolean;
  visible?: boolean;
  config?: Record<string, unknown>;
}

/** Element after normalization, ready to persist (projectId assigned later). */
export interface NormalizedElement {
  id: string;
  type: ProjectElementType;
  name: string;
  layerOrder: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  locked: boolean;
  visible: boolean;
  config: Record<string, unknown>;
  projectId?: string;
}
