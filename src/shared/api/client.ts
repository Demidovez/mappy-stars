import { getApiBaseUrl } from "./api-base-url";
import { authorizedFetch } from "./auth-bridge";
import { readGalleryPreviewBrowserCache, resolveGalleryPreviewThumbResponse } from "./gallery-preview-browser-cache";
import { ApiRequestError, toErrorMessage } from "./http-error";
import {
  type ApiUser,
  type AuthResponse,
  type EditorProject,
  type ExportJob,
  type OtpSendResponse,
  type ProjectSummary,
  type UserImageSummary,
} from "./types";

import type { ContactFormOrigin } from "@/shared/lib/contact-form-origin";

const API_BASE_URL = getApiBaseUrl();

async function parseJsonBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json") && response.status !== 204) {
    return response.json();
  }

  return null;
}

async function publicJsonRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  const body = await parseJsonBody(response);

  if (!response.ok) {
    throw new ApiRequestError(toErrorMessage(body, response.statusText || "Request failed"), response.status, body);
  }

  return body as T;
}

async function guestJsonRequest<T>(path: string, guestToken: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Guest-Token": guestToken,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  const body = await parseJsonBody(response);

  if (!response.ok) {
    throw new ApiRequestError(toErrorMessage(body, response.statusText || "Request failed"), response.status, body);
  }

  return body as T;
}

function serializeEditorStateBody(project: EditorProject) {
  return {
    name: project.name,
    description: project.description ?? undefined,
    posterWidth: project.posterWidth,
    posterHeight: project.posterHeight,
    backgroundColor: project.backgroundColor,
    posterBackgroundUserImageId: project.posterBackgroundUserImageId,
    posterBackgroundObjectFit: project.posterBackgroundObjectFit,
    posterBackgroundObjectPosition: project.posterBackgroundObjectPosition,
    posterBackgroundImageVisible: project.posterBackgroundImageVisible,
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
      visible: element.visible !== false,
      config: element.config,
    })),
  };
}

async function authorizedJsonRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authorizedFetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  const body = await parseJsonBody(response);

  if (!response.ok) {
    throw new ApiRequestError(toErrorMessage(body, response.statusText || "Request failed"), response.status, body);
  }

  return body as T;
}

export { ApiRequestError } from "./http-error";

export async function sendOtp(payload: { email: string; userId?: string }): Promise<OtpSendResponse> {
  return publicJsonRequest<OtpSendResponse>("/auth/otp/send", {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export async function verifyOtp(payload: {
  intent: "login" | "register";
  otp: string;
  userId: string;
  accountExistedAtSend?: boolean;
  firstName?: string;
  lastName?: string;
}): Promise<AuthResponse> {
  return publicJsonRequest<AuthResponse>("/auth/otp/verify", {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export async function completeProfileName(payload: {
  firstName: string;
  lastName: string;
}): Promise<{ user: ApiUser }> {
  return authorizedJsonRequest<{ user: ApiUser }>("/auth/profile", {
    body: JSON.stringify(payload),
    method: "PATCH",
  });
}

export async function logout() {
  return publicJsonRequest<{ success: boolean }>("/auth/logout", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function refreshAuth(): Promise<AuthResponse> {
  return publicJsonRequest<AuthResponse>("/auth/refresh", {
    body: JSON.stringify({}),
    method: "POST",
  });
}

export async function getProfile() {
  return authorizedJsonRequest<ApiUser>("/auth/me", { method: "GET" });
}

export async function listProjects() {
  return authorizedJsonRequest<ProjectSummary[]>("/projects", {
    method: "GET",
  });
}

export async function createProject(payload?: { description?: string; name?: string }) {
  return authorizedJsonRequest<EditorProject>("/projects", {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}

export type CreateGuestProjectResponse = EditorProject & { guestToken: string };

export async function createGuestProject(payload?: { description?: string; name?: string }) {
  return publicJsonRequest<CreateGuestProjectResponse>("/projects/guest", {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}

export async function getGuestEditorState(projectId: string, guestToken: string) {
  return guestJsonRequest<EditorProject>(`/projects/guest/${projectId}/editor-state`, guestToken, { method: "GET" });
}

export async function claimGuestProject(projectId: string, guestToken: string) {
  return authorizedJsonRequest<EditorProject>(`/projects/guest/${projectId}/claim`, {
    method: "POST",
    body: JSON.stringify({ guestToken }),
  });
}

const PROJECT_NAME_MAX_LENGTH = 120;

function cloneElementsWithNewIds(project: EditorProject): EditorProject["elements"] {
  return project.elements.map((element) => ({
    ...element,
    id: crypto.randomUUID(),
  }));
}

export async function duplicateEditorProject(source: EditorProject, duplicateName: string): Promise<EditorProject> {
  const trimmedName =
    duplicateName.trim().slice(0, PROJECT_NAME_MAX_LENGTH) || source.name.slice(0, PROJECT_NAME_MAX_LENGTH);

  const created = await createProject({
    name: trimmedName,
    description: source.description?.trim() ? source.description : undefined,
  });

  const duplicated: EditorProject = {
    ...created,
    name: trimmedName,
    description: source.description,
    posterWidth: source.posterWidth,
    posterHeight: source.posterHeight,
    backgroundColor: source.backgroundColor,
    posterBackgroundUserImageId: source.posterBackgroundUserImageId,
    posterBackgroundObjectFit: source.posterBackgroundObjectFit,
    posterBackgroundObjectPosition: source.posterBackgroundObjectPosition,
    posterBackgroundImageVisible: source.posterBackgroundImageVisible,
    elements: cloneElementsWithNewIds(source),
  };

  return saveEditorState(duplicated);
}

export async function deleteProject(projectId: string) {
  return authorizedJsonRequest<{ success: boolean }>(`/projects/${projectId}`, {
    method: "DELETE",
  });
}

export async function updateProject(projectId: string, payload: { description?: null | string; name?: string }) {
  return authorizedJsonRequest<ProjectSummary>(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function getEditorState(projectId: string) {
  return authorizedJsonRequest<EditorProject>(`/projects/${projectId}/editor-state`, { method: "GET" });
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
  projectId: string,
  normalizedConfigJson: string,
  init?: { clientBake?: boolean; signal?: AbortSignal },
): Promise<string> {
  const configParam = base64UrlEncodeUtf8(normalizedConfigJson);

  let url = `${API_BASE_URL}/projects/${projectId}/star-map/preview?config=${encodeURIComponent(configParam)}`;

  if (init?.clientBake) {
    url += "&clientBake=true";
  }

  const response = await authorizedFetch(url, {
    method: "GET",
    cache: init?.clientBake ? "no-store" : "default",
    signal: init?.signal,
  });

  if (!response.ok) {
    const text = await response.text();

    throw new Error(text || response.statusText || "Star map preview failed");
  }

  return response.text();
}

/**
 * Triggers server-side star-map SVG generation for the project (uses dimensions from saved editor state).
 * Call after persisting layout so GET `/projects/:id/star-map` matches the canvas.
 */
export async function refreshProjectStarMapImage(projectId: string): Promise<void> {
  const response = await authorizedFetch(`${API_BASE_URL}/projects/${projectId}/star-map`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();

    throw new Error(text || response.statusText || "Star map refresh failed");
  }

  await response.text();
}

export async function saveEditorState(project: EditorProject, guestToken?: null | string) {
  if (guestToken) {
    return guestJsonRequest<EditorProject>(`/projects/guest/${project.id}/editor-state`, guestToken, {
      method: "PUT",
      body: JSON.stringify(serializeEditorStateBody(project)),
    });
  }

  return authorizedJsonRequest<EditorProject>(`/projects/${project.id}/editor-state`, {
    method: "PUT",
    body: JSON.stringify(serializeEditorStateBody(project)),
  });
}

export interface TopupPricingOption {
  credits: number;
  priceUsd: number;
  pricingId: string;
}

export interface CreditsPricing {
  exportCost: number;
  freeSignupCredits: number;
  plusCredits: number;
  plusPriceUsd: number;
  topupCredits: number;
  topupOptions: TopupPricingOption[];
  topupUnitPriceUsd: number;
}

export async function getPublicPricing() {
  return publicJsonRequest<CreditsPricing>("/billing/pricing", { method: "GET" });
}

export async function getBillingState() {
  return authorizedJsonRequest<{
    availableTiers: string[];
    credits: number;
    currentTier: string;
    pricing: CreditsPricing;
  }>("/billing/me", { method: "GET" });
}

export interface FreemiusCheckoutOptions {
  baseUrl: string;
  link: string;
  options: Record<string, unknown>;
}

export interface FreemiusClientConfig {
  productId: string;
  publicKey: string;
}

export type CheckoutResponse =
  | { checkoutOptions: FreemiusCheckoutOptions; freemiusClient: FreemiusClientConfig; status: "overlay" }
  | { credits: number; currentTier: string; status: "completed" };

export async function syncBillingPurchase(licenseId: string) {
  return authorizedJsonRequest<{
    credits: number;
    creditsGranted: number;
    currentTier: string;
  }>("/billing/sync", {
    method: "POST",
    body: JSON.stringify({ licenseId }),
  });
}

export async function purchaseCheckout(payload: {
  kind: "credits_topup" | "plus_plan";
  pricingId?: string;
  quantity?: number;
}) {
  return authorizedJsonRequest<CheckoutResponse>("/billing/checkout", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createExportJob(projectId: string, format: "pdf" | "png") {
  return authorizedJsonRequest<ExportJob>(`/exports/projects/${projectId}/jobs`, {
    method: "POST",
    body: JSON.stringify({ format }),
  });
}

export async function downloadExportJob(jobId: string, fileName: string) {
  const response = await authorizedFetch(`${API_BASE_URL}/exports/jobs/${jobId}/download`, { method: "GET" });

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

export async function submitContactMessage(payload: {
  contact: string;
  locale: "en" | "ru";
  message: string;
  origin?: ContactFormOrigin;
}) {
  return publicJsonRequest<{ ok: true }>("/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listUserImages() {
  return authorizedJsonRequest<UserImageSummary[]>("/user-images", {
    method: "GET",
  });
}

export async function uploadUserImage(file: File): Promise<UserImageSummary> {
  const form = new FormData();

  form.append("file", file);

  const response = await authorizedFetch(`${API_BASE_URL}/user-images`, {
    method: "POST",
    body: form,
    cache: "no-store",
  });

  const body = await parseJsonBody(response);

  if (!response.ok) {
    throw new ApiRequestError(toErrorMessage(body, response.statusText || "Request failed"), response.status, body);
  }

  return body as UserImageSummary;
}

export async function renameUserImage(imageId: string, displayName: string) {
  return authorizedJsonRequest<UserImageSummary>(`/user-images/${imageId}`, {
    method: "PATCH",
    body: JSON.stringify({ displayName }),
  });
}

export async function deleteUserImage(imageId: string) {
  return authorizedJsonRequest<{ success: true }>(`/user-images/${imageId}`, {
    method: "DELETE",
  });
}

export async function fetchUserImageBlob(imageId: string): Promise<Blob> {
  const response = await authorizedFetch(`${API_BASE_URL}/user-images/${imageId}/file`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();

    throw new Error(text || response.statusText || "Failed to load image");
  }

  return response.blob();
}

export async function fetchUserImageThumbBlob(imageId: string): Promise<Blob> {
  const cachedBlob = await readGalleryPreviewBrowserCache(imageId);

  if (cachedBlob) {
    return cachedBlob;
  }

  const response = await authorizedFetch(`${API_BASE_URL}/user-images/${imageId}/thumb`, {
    method: "GET",
    cache: "default",
  });

  return resolveGalleryPreviewThumbResponse(imageId, response);
}

/** Gallery grid preview: thumb when available, otherwise the original file. */
export async function fetchUserImagePreviewBlob(imageId: string): Promise<Blob> {
  try {
    return await fetchUserImageThumbBlob(imageId);
  } catch {
    return fetchUserImageBlob(imageId);
  }
}
