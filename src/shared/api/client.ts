import {
  type AuthResponse,
  type EditorProject,
  type ExportJob,
  type ProjectSummary,
  type ApiUser,
} from "./types";

/** Backend global prefix is `/api` (see Nest `setGlobalPrefix`). Env is the host origin, with or without `/api`. */
function resolvePublicApiBase(): string {
  const raw =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : null;
  const fallbackOrigin = "http://localhost:4000";
  const trimmed = (raw ?? fallbackOrigin).replace(/\/$/, "");
  if (trimmed.endsWith("/api")) {
    return trimmed;
  }
  return `${trimmed}/api`;
}

const API_BASE_URL = resolvePublicApiBase();

function toErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") {
    return fallback;
  }

  const record = body as Record<string, unknown>;
  const message = "message" in body ? record.message : undefined;

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (Array.isArray(message)) {
    const parts = message.filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    );

    if (parts.length > 0) {
      return parts.join("\n");
    }
  }

  const error = "error" in body ? record.error : undefined;

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const body =
    contentType.includes("application/json") && response.status !== 204
      ? await response.json()
      : null;

  if (!response.ok) {
    throw new Error(
      toErrorMessage(body, response.statusText || "Request failed"),
    );
  }

  return body as T;
}

export function register(payload: {
  email: string;
  password: string;
  displayName?: string;
}) {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: { email: string; password: string }) {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function refreshSession(refreshToken: string) {
  return request<AuthResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
}

export function getProfile(accessToken: string) {
  return request<ApiUser>("/auth/me", {}, accessToken);
}

export function listProjects(accessToken: string) {
  return request<ProjectSummary[]>("/projects", {}, accessToken);
}

export function createProject(
  accessToken: string,
  payload?: { name?: string; description?: string },
) {
  return request<EditorProject>(
    "/projects",
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
    accessToken,
  );
}

export function deleteProject(accessToken: string, projectId: string) {
  return request<{ success: boolean }>(
    `/projects/${projectId}`,
    {
      method: "DELETE",
    },
    accessToken,
  );
}

export function updateProject(
  accessToken: string,
  projectId: string,
  payload: { name?: string; description?: string | null },
) {
  return request<ProjectSummary>(
    `/projects/${projectId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export function getEditorState(accessToken: string, projectId: string) {
  return request<EditorProject>(
    `/projects/${projectId}/editor-state`,
    {},
    accessToken,
  );
}

export function getAppVersion() {
  return request<{ version: string }>("/health/version", { method: "GET" });
}

export function getStarMapImage(projectId: string, updatedAt?: string) {
  return `${API_BASE_URL}/projects/${projectId}/star-map?v=${updatedAt || Date.now()}`;
}

/** Base64url (no padding) for stable, URL-safe preview cache keys. */
function base64UrlEncodeUtf8(plain: string): string {
  const bytes = new TextEncoder().encode(plain);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Fetches live star-map SVG via GET so the browser HTTP cache can reuse responses.
 * `normalizedConfigJson` must match `JSON.stringify(normalizeStarMapConfig(...))` for a stable URL.
 */
export async function fetchStarMapPreview(
  accessToken: string,
  projectId: string,
  normalizedConfigJson: string,
  init?: { signal?: AbortSignal },
): Promise<string> {
  const configParam = base64UrlEncodeUtf8(normalizedConfigJson);
  const url = `${API_BASE_URL}/projects/${projectId}/star-map/preview?config=${encodeURIComponent(configParam)}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "default",
    signal: init?.signal,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText || "Star map preview failed");
  }

  return response.text();
}

export function saveEditorState(accessToken: string, project: EditorProject) {
  return request<EditorProject>(
    `/projects/${project.id}/editor-state`,
    {
      method: "PUT",
      body: JSON.stringify({
        name: project.name,
        description: project.description,
        posterWidth: project.posterWidth,
        posterHeight: project.posterHeight,
        backgroundColor: project.backgroundColor,
        elements: project.elements.map((element) => ({
          id: element.id,
          type: element.type,
          name: element.name,
          x: element.x,
          y: element.y,
          width: element.width,
          height: element.height,
          rotation: element.rotation,
          locked: element.locked,
          config: element.config,
        })),
      }),
    },
    accessToken,
  );
}

export function redeemPromoCode(accessToken: string, code: string) {
  return request<{
    success: boolean;
    currentTier: string;
    promoCode: string;
    activatedAt: string;
  }>(
    "/billing/promo-codes/redeem",
    {
      method: "POST",
      body: JSON.stringify({ code }),
    },
    accessToken,
  );
}

export function getBillingState(accessToken: string) {
  return request<{
    currentTier: string;
    promoCodeActivatedAt: string | null;
    availableTiers: string[];
  }>("/billing/me", {}, accessToken);
}

export function createExportJob(
  accessToken: string,
  projectId: string,
  format: "png" | "pdf",
) {
  return request<ExportJob>(
    `/exports/projects/${projectId}/jobs`,
    {
      method: "POST",
      body: JSON.stringify({ format }),
    },
    accessToken,
  );
}

export async function downloadExportJob(
  accessToken: string,
  jobId: string,
  fileName: string,
) {
  const response = await fetch(
    `${API_BASE_URL}/exports/jobs/${jobId}/download`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error("Failed to download export");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
