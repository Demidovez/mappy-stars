import { type EditorElement, type EditorProject, type ProjectConfig } from "../types";

/**
 * Bidirectional undo/redo delta between two contiguous editor states. Instead of
 * deep-cloning the whole project per history step (unbounded heap growth — see H20),
 * a patch stores only what actually changed: the changed/added/removed elements and
 * any changed scalar/background fields, in both directions.
 *
 * This relies on the editor reducer being immutable — unchanged elements keep their
 * object identity across states, so a reference-equality diff captures exactly the
 * mutated subset. Unchanged elements are reconstructed by id from the live state at
 * apply time (structural sharing), never stored.
 */

type ProjectScalarPatch = Partial<Pick<EditorProject, "name">>;
type ConfigScalarPatch = Partial<
  Pick<ProjectConfig, "background" | "height" | "posterSizePresetId" | "version" | "width">
>;

export interface ProjectPatch {
  nextConfig: ConfigScalarPatch;
  /** Elements needed to reconstruct the "after" state (changed + added), cloned. */
  nextElements: Record<string, EditorElement>;
  nextOrder: string[];
  nextScalars: ProjectScalarPatch;
  prevConfig: ConfigScalarPatch;
  /** Elements needed to reconstruct the "before" state (changed + removed), cloned. */
  prevElements: Record<string, EditorElement>;
  prevOrder: string[];
  prevScalars: ProjectScalarPatch;
}

// Only `name` is a user-editable, undoable project scalar. `createdAt`/`updatedAt`
// are server-managed — `updatedAt` in particular is the optimistic-concurrency base
// (`baseUpdatedAt`), so letting undo restore a stale value would make the very next
// autosave 409 against the live server revision. History leaves them at the live value.
const PROJECT_SCALAR_KEYS = ["name"] as const;
const CONFIG_SCALAR_KEYS = ["background", "height", "posterSizePresetId", "version", "width"] as const;

function diffScalars<T extends object>(
  before: T,
  after: T,
  keys: ReadonlyArray<keyof T>,
): { next: Partial<T>; prev: Partial<T> } {
  const prev: Partial<T> = {};
  const next: Partial<T> = {};

  for (const key of keys) {
    if (!Object.is(before[key], after[key])) {
      // Clone stored values so later in-place edits elsewhere can't corrupt history
      // (matches the previous snapshot behavior; only changed fields are cloned).
      prev[key] = structuredClone(before[key]);
      next[key] = structuredClone(after[key]);
    }
  }

  return { prev, next };
}

/** Computes the reverse+forward delta to move between `before` and `after`. */
export function diffProjects(before: EditorProject, after: EditorProject): ProjectPatch {
  const scalars = diffScalars(before, after, PROJECT_SCALAR_KEYS);
  const config = diffScalars(before.config, after.config, CONFIG_SCALAR_KEYS);
  const beforeById = new Map(before.config.elements.map((el) => [el.id, el]));
  const afterById = new Map(after.config.elements.map((el) => [el.id, el]));
  const prevElements: Record<string, EditorElement> = {};
  const nextElements: Record<string, EditorElement> = {};

  for (const el of before.config.elements) {
    // Removed, or changed (different object identity) — needed to restore "before".
    if (afterById.get(el.id) !== el) {
      prevElements[el.id] = structuredClone(el);
    }
  }

  for (const el of after.config.elements) {
    // Added, or changed — needed to restore "after".
    if (beforeById.get(el.id) !== el) {
      nextElements[el.id] = structuredClone(el);
    }
  }

  return {
    prevScalars: scalars.prev,
    nextScalars: scalars.next,
    prevConfig: config.prev,
    nextConfig: config.next,
    prevOrder: before.config.elements.map((el) => el.id),
    nextOrder: after.config.elements.map((el) => el.id),
    prevElements,
    nextElements,
  };
}

/**
 * Rebuilds a full project by applying one side of a patch onto the live `current`
 * project. Unchanged elements are taken by id from `current` (structural sharing);
 * changed/added/removed ones come from the stored side of the patch.
 */
export function applyProjectPatch(
  current: EditorProject,
  patch: ProjectPatch,
  direction: "next" | "prev",
): EditorProject {
  const useNext = direction === "next";
  const order = useNext ? patch.nextOrder : patch.prevOrder;
  const stored = useNext ? patch.nextElements : patch.prevElements;
  const scalars = useNext ? patch.nextScalars : patch.prevScalars;
  const config = useNext ? patch.nextConfig : patch.prevConfig;
  const currentById = new Map(current.config.elements.map((el) => [el.id, el]));

  const elements = order
    .map((id) => stored[id] ?? currentById.get(id))
    .filter((el): el is EditorElement => el !== undefined);

  return {
    ...current,
    ...scalars,
    config: {
      ...current.config,
      ...config,
      elements,
    },
  };
}
