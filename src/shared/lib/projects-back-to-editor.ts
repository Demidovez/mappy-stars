const PROJECTS_BACK_TO_EDITOR_ID_KEY = "mappy:projectsBackToEditorId";
const EDITOR_PROJECT_PATH = /^\/projects\/[^/]+$/;
const WORKSPACE_PATH = /^\/projects(\/|$)/;

let previousPathname: null | string = null;
let allowBackToEditorOnProjectsList = false;
let hasCompletedInitialPageLoadSync = false;

const backToEditorProjectIdListeners = new Set<() => void>();

function notifyBackToEditorProjectIdChanged(): void {
  backToEditorProjectIdListeners.forEach((listener) => listener());
}

export function subscribeProjectsBackToEditorProjectId(listener: () => void): () => void {
  backToEditorProjectIdListeners.add(listener);

  return () => {
    backToEditorProjectIdListeners.delete(listener);
  };
}

function normalizeWorkspacePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function isEditorProjectPath(pathname: string): boolean {
  return EDITOR_PROJECT_PATH.test(normalizeWorkspacePathname(pathname));
}

function readEditorProjectIdFromPath(pathname: string): string {
  const normalizedPathname = normalizeWorkspacePathname(pathname);

  if (!isEditorProjectPath(normalizedPathname)) {
    return "";
  }

  return normalizedPathname.slice("/projects/".length).split("/")[0] ?? "";
}

export function resetProjectsBackToEditorPathSyncForTests(): void {
  previousPathname = null;
  allowBackToEditorOnProjectsList = false;
  hasCompletedInitialPageLoadSync = false;
}

function readSessionStorageItem(key: string): null | string {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(key);
    const value = typeof raw === "string" ? raw.trim() : "";

    return value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeSessionStorageItem(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // ignore quota / private mode
  }
}

function removeSessionStorageItem(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function clearStaleBackToEditorStateAfterPageLoad(): void {
  removeSessionStorageItem(PROJECTS_BACK_TO_EDITOR_ID_KEY);
  allowBackToEditorOnProjectsList = false;
  previousPathname = null;
  notifyBackToEditorProjectIdChanged();
}

export function readProjectsBackToEditorProjectId(): null | string {
  return readSessionStorageItem(PROJECTS_BACK_TO_EDITOR_ID_KEY);
}

export function clearProjectsBackToEditorProjectId(): void {
  removeSessionStorageItem(PROJECTS_BACK_TO_EDITOR_ID_KEY);
  allowBackToEditorOnProjectsList = false;
  notifyBackToEditorProjectIdChanged();
}

export function markProjectsBackToEditor(projectId: string): void {
  const normalizedProjectId = projectId.trim();

  if (normalizedProjectId.length === 0) {
    return;
  }

  writeSessionStorageItem(PROJECTS_BACK_TO_EDITOR_ID_KEY, normalizedProjectId);
  allowBackToEditorOnProjectsList = true;
  notifyBackToEditorProjectIdChanged();
}

export function syncProjectsBackToEditorPath(pathname: string): void {
  if (!hasCompletedInitialPageLoadSync) {
    hasCompletedInitialPageLoadSync = true;
    clearStaleBackToEditorStateAfterPageLoad();
  }

  const normalizedPathname = normalizeWorkspacePathname(pathname);

  if (!WORKSPACE_PATH.test(normalizedPathname)) {
    clearProjectsBackToEditorProjectId();
    previousPathname = normalizedPathname;

    return;
  }

  const openedProjectsFromEditor =
    previousPathname !== null && isEditorProjectPath(previousPathname) && normalizedPathname === "/projects";

  const openedProjectsFromElsewhere =
    normalizedPathname === "/projects" &&
    previousPathname !== null &&
    previousPathname !== "/projects" &&
    !isEditorProjectPath(previousPathname);

  const returnedToProjectsListWithoutEditor =
    normalizedPathname === "/projects" && previousPathname === "/projects" && !allowBackToEditorOnProjectsList;

  if (openedProjectsFromEditor && previousPathname !== null) {
    const projectId = readEditorProjectIdFromPath(previousPathname);

    if (projectId.length > 0) {
      writeSessionStorageItem(PROJECTS_BACK_TO_EDITOR_ID_KEY, projectId);
      allowBackToEditorOnProjectsList = true;
    }
  } else if (!allowBackToEditorOnProjectsList && (openedProjectsFromElsewhere || returnedToProjectsListWithoutEditor)) {
    clearProjectsBackToEditorProjectId();
  }

  if (isEditorProjectPath(normalizedPathname)) {
    clearProjectsBackToEditorProjectId();
  }

  previousPathname = normalizedPathname;
  notifyBackToEditorProjectIdChanged();
}
