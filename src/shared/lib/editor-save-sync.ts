import { type EditorElement, type EditorProject } from "@/entities/project";

export type PostSaveSyncDecision = { action: "retry" } | { action: "sync"; saved: EditorProject };

type ComparableElement = EditorElement;

function projectElementSnapshotForCompare(element: ComparableElement) {
  return {
    config: element.config,
    height: element.height,
    id: element.id,
    locked: element.locked,
    rotation: element.rotation,
    type: element.type,
    visible: element.visible !== false,
    width: element.width,
    x: element.x,
    y: element.y,
  };
}

function elementsConfigDeepEqual(persistedElements: EditorElement[], savedElements: EditorElement[]): boolean {
  if (persistedElements.length !== savedElements.length) {
    return false;
  }

  const persistedById = new Map(persistedElements.map((element) => [element.id, element]));

  for (const savedElement of savedElements) {
    const persistedElement = persistedById.get(savedElement.id);

    if (!persistedElement) {
      return false;
    }

    const persistedSnapshot = JSON.stringify(projectElementSnapshotForCompare(persistedElement));
    const savedSnapshot = JSON.stringify(projectElementSnapshotForCompare(savedElement));

    if (persistedSnapshot !== savedSnapshot) {
      return false;
    }
  }

  return true;
}

/**
 * Pick which project snapshot to PUT. Honors the caller-provided project when it is still the
 * live document; otherwise persists newer local edits (e.g. user edited while save was queued).
 */
export function resolveProjectToPersist(requestedProject: EditorProject, liveProject: EditorProject): EditorProject {
  if (liveProject === requestedProject) {
    return requestedProject;
  }

  return liveProject;
}

/**
 * After a PUT completes, decide whether the server response may replace local editor state.
 * If the user edited during the request, `projectNow` is a newer object — skip sync and retry save.
 */
export function resolvePostSaveSync(
  projectAtSaveStart: EditorProject,
  projectNow: EditorProject,
  saved: EditorProject,
): PostSaveSyncDecision {
  if (projectAtSaveStart !== projectNow) {
    return { action: "retry" };
  }

  return { action: "sync", saved };
}

/**
 * Merge the PUT payload with the server response after a successful save.
 * Server metadata wins; element configs from the response win when they match what we sent
 * or when the server removed layers. Otherwise keep the persisted snapshot (guards against
 * stale responses overwriting a just-selected divider custom shape).
 */
export function resolveSyncedProjectAfterSave(persisted: EditorProject, saved: EditorProject): EditorProject {
  const persistedIds = new Set(persisted.config.elements.map((element) => element.id));
  const savedIds = new Set(saved.config.elements.map((element) => element.id));
  const serverRemovedElements = [...persistedIds].some((id) => !savedIds.has(id));

  if (serverRemovedElements) {
    return saved;
  }

  if (elementsConfigDeepEqual(persisted.config.elements, saved.config.elements)) {
    return saved;
  }

  return {
    ...persisted,
    createdAt: saved.createdAt,
    name: saved.name,
    updatedAt: saved.updatedAt,
    exportContentSignature: saved.exportContentSignature,
    reusableExportFormats: saved.reusableExportFormats,
  };
}

/** Keep only selection ids that still exist in the server-normalized project document. */
export function reconcileSelectedElementIdsAfterSave(
  saved: EditorProject,
  selectedElementIds: readonly string[],
): string[] {
  const idSet = new Set(saved.config.elements.map((element) => element.id));

  return selectedElementIds.filter((id) => idSet.has(id));
}
