import type { ProjectElementType } from "@/server/modules/common/enums";

/** Input element from the client (mirrors the old ProjectElementInputDto). */
export interface ProjectElementInput {
  height: number;
  type: ProjectElementType;
  width: number;
  x: number;
  y: number;
  config?: Record<string, unknown>;
  id?: string;
  locked?: boolean;
  name?: string;
  rotation?: number;
  visible?: boolean;
}

/** Element after normalization, ready to persist (projectId assigned later). */
export interface NormalizedElement {
  config: Record<string, unknown>;
  height: number;
  id: string;
  layerOrder: number;
  locked: boolean;
  name: string;
  rotation: number;
  type: ProjectElementType;
  visible: boolean;
  width: number;
  x: number;
  y: number;
  projectId?: string;
}
