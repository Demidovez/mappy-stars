import { fetchProjectThumbBlob } from "@/shared/api";
import { ApiRequestError } from "@/shared/api/http-error";
import { API_ERROR } from "@/shared/lib/error-codes";

import { getProjectListPreviewUrl, setProjectListPreviewUrl } from "./projects-list-preview-cache";

import type { ProjectSummary } from "@/shared/api";

const PROJECT_LIST_PREVIEW_CONCURRENCY = 6;
/** Background thumb renders can take several seconds; poll until ready or give up. */
const PROJECT_THUMB_NOT_READY_POLL_INTERVAL_MS = 2000;
const PROJECT_THUMB_NOT_READY_MAX_ATTEMPTS = 30;

type LoadProjectListPreviewsInput = {
  existing: Record<string, string>;
  projects: ProjectSummary[];
  isCancelled: () => boolean;
  onItemLoading: (projectId: string, loading: boolean) => void;
  onItemFailed?: (projectId: string) => void;
  onItemLoaded?: (projectId: string, url: string) => void;
};

function isProjectThumbNotReadyError(error: unknown): boolean {
  return error instanceof ApiRequestError && error.code === API_ERROR.PROJECT_THUMB_NOT_READY;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchProjectThumbBlobWhenReady(project: ProjectSummary, isCancelled: () => boolean): Promise<Blob> {
  let lastError: unknown;

  for (let attempt = 0; attempt < PROJECT_THUMB_NOT_READY_MAX_ATTEMPTS; attempt += 1) {
    if (isCancelled()) {
      throw lastError instanceof Error ? lastError : new Error("Project thumbnail load cancelled");
    }

    try {
      return await fetchProjectThumbBlob(project.id, project.thumbContentSignature);
    } catch (error) {
      lastError = error;

      if (!isProjectThumbNotReadyError(error) || attempt === PROJECT_THUMB_NOT_READY_MAX_ATTEMPTS - 1) {
        throw error;
      }

      await sleep(PROJECT_THUMB_NOT_READY_POLL_INTERVAL_MS);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Failed to load project thumbnail");
}

async function loadProjectListPreview(project: ProjectSummary, isCancelled: () => boolean): Promise<string> {
  const cachedUrl = getProjectListPreviewUrl(project.id, project.thumbContentSignature);

  if (cachedUrl) {
    return cachedUrl;
  }

  const blob = await fetchProjectThumbBlobWhenReady(project, isCancelled);

  return setProjectListPreviewUrl(project.id, project.thumbContentSignature, blob);
}

export async function loadProjectListPreviews(input: LoadProjectListPreviewsInput): Promise<Record<string, string>> {
  const next: Record<string, string> = { ...input.existing };
  const toLoad: ProjectSummary[] = [];

  for (const project of input.projects) {
    const cachedUrl = getProjectListPreviewUrl(project.id, project.thumbContentSignature);

    if (next[project.id] === cachedUrl && cachedUrl) {
      continue;
    }

    delete next[project.id];

    if (cachedUrl) {
      next[project.id] = cachedUrl;
      input.onItemLoaded?.(project.id, cachedUrl);
      continue;
    }

    toLoad.push(project);
  }

  if (toLoad.length === 0 || input.isCancelled()) {
    return next;
  }

  for (const project of toLoad) {
    input.onItemLoading(project.id, true);
  }

  const pendingLoadingIds = new Set(toLoad.map((project) => project.id));

  try {
    let nextIndex = 0;

    const worker = async () => {
      while (!input.isCancelled()) {
        const index = nextIndex;

        nextIndex += 1;

        if (index >= toLoad.length) {
          return;
        }

        const project = toLoad[index];

        if (!project) {
          return;
        }

        try {
          const url = await loadProjectListPreview(project, input.isCancelled);

          if (input.isCancelled()) {
            return;
          }

          next[project.id] = url;
          input.onItemLoaded?.(project.id, url);
        } catch {
          if (!input.isCancelled()) {
            input.onItemFailed?.(project.id);
          }
        } finally {
          if (pendingLoadingIds.delete(project.id)) {
            input.onItemLoading(project.id, false);
          }
        }
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(PROJECT_LIST_PREVIEW_CONCURRENCY, toLoad.length) }, () => worker()),
    );
  } finally {
    for (const projectId of pendingLoadingIds) {
      input.onItemLoading(projectId, false);
    }
  }

  return next;
}
