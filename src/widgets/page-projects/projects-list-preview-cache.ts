function previewCacheKey(projectId: string, thumbContentSignature: null | string): string {
  return `${projectId}:${thumbContentSignature ?? "none"}`;
}

const previewUrlByCacheKey = new Map<string, string>();

export function getProjectListPreviewUrl(projectId: string, thumbContentSignature: null | string): string | undefined {
  return previewUrlByCacheKey.get(previewCacheKey(projectId, thumbContentSignature));
}

export function setProjectListPreviewUrl(projectId: string, thumbContentSignature: null | string, blob: Blob): string {
  const key = previewCacheKey(projectId, thumbContentSignature);
  const existing = previewUrlByCacheKey.get(key);

  if (existing) {
    return existing;
  }

  const url = URL.createObjectURL(blob);

  previewUrlByCacheKey.set(key, url);

  return url;
}

export function evictProjectListPreview(projectId: string): void {
  for (const [key, url] of previewUrlByCacheKey) {
    if (!key.startsWith(`${projectId}:`)) {
      continue;
    }

    URL.revokeObjectURL(url);
    previewUrlByCacheKey.delete(key);
  }
}

export function syncProjectListPreviewCache(
  projects: ReadonlyArray<{ id: string; thumbContentSignature: null | string }>,
): void {
  const validKeys = new Set(projects.map((project) => previewCacheKey(project.id, project.thumbContentSignature)));

  for (const [key, url] of previewUrlByCacheKey) {
    if (validKeys.has(key)) {
      continue;
    }

    URL.revokeObjectURL(url);
    previewUrlByCacheKey.delete(key);
  }
}

export function buildProjectListPreviewMap(
  projects: ReadonlyArray<{ id: string; thumbContentSignature: null | string }>,
): Record<string, string> {
  const map: Record<string, string> = {};

  for (const project of projects) {
    const url = getProjectListPreviewUrl(project.id, project.thumbContentSignature);

    if (url) {
      map[project.id] = url;
    }
  }

  return map;
}

export function releaseDetachedProjectListPreviewUrls(urls: Record<string, string>): void {
  for (const [projectId, url] of Object.entries(urls)) {
    const stillCached = [...previewUrlByCacheKey.entries()].some(([key, cachedUrl]) => {
      return key.startsWith(`${projectId}:`) && cachedUrl === url;
    });

    if (stillCached) {
      continue;
    }

    URL.revokeObjectURL(url);
  }
}

export function clearProjectListPreviewCache(): void {
  for (const url of previewUrlByCacheKey.values()) {
    URL.revokeObjectURL(url);
  }

  previewUrlByCacheKey.clear();
}
