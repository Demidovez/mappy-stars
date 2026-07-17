import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiRequestError } from "@/shared/api/http-error";
import { API_ERROR } from "@/shared/lib/error-codes";
import {
  clearProjectListPreviewCache,
  setProjectListPreviewUrl,
} from "@/widgets/page-projects/projects-list-preview-cache";
import { loadProjectListPreviews } from "@/widgets/page-projects/projects-list-preview-loader";

import type { ProjectSummary } from "@/shared/api";

const { fetchProjectThumbBlob } = vi.hoisted(() => ({
  fetchProjectThumbBlob: vi.fn<(projectId: string, contentSignature?: null | string) => Promise<Blob>>(),
}));

vi.mock("@/shared/api", () => ({
  fetchProjectThumbBlob,
}));

function makeProject(id: string, thumbContentSignature: null | string = null): ProjectSummary {
  return {
    backgroundColor: "#000000",
    createdAt: "2026-01-01T00:00:00.000Z",
    elementCount: 1,
    height: 100,
    id,
    name: id,
    starMapDate: null,
    starMapLat: null,
    starMapLon: null,
    thumbContentSignature,
    lastSavedAt: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    width: 100,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  clearProjectListPreviewCache();
  fetchProjectThumbBlob.mockResolvedValue(new Blob(["preview"], { type: "image/webp" }));
});

afterEach(() => {
  clearProjectListPreviewCache();
  vi.useRealTimers();
});

describe("loadProjectListPreviews", () => {
  it("fetches missing previews concurrently", async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    fetchProjectThumbBlob.mockImplementation(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => {
        setTimeout(resolve, 5);
      });
      inFlight -= 1;

      return new Blob(["preview"], { type: "image/webp" });
    });

    const onItemLoaded = vi.fn();

    await loadProjectListPreviews({
      existing: {},
      projects: [makeProject("a"), makeProject("b"), makeProject("c")],
      isCancelled: () => false,
      onItemLoaded,
      onItemLoading: vi.fn(),
    });

    expect(fetchProjectThumbBlob).toHaveBeenCalledTimes(3);
    expect(maxInFlight).toBeGreaterThan(1);
    expect(onItemLoaded).toHaveBeenCalledTimes(3);
  });

  it("clears loading state once per project when previews finish loading", async () => {
    const onItemLoading = vi.fn();

    await loadProjectListPreviews({
      existing: {},
      projects: [makeProject("a"), makeProject("b")],
      isCancelled: () => false,
      onItemLoading,
      onItemLoaded: vi.fn(),
    });

    expect(onItemLoading.mock.calls.filter(([, loading]) => loading === false)).toEqual([
      ["a", false],
      ["b", false],
    ]);
  });

  it("clears loading state when cancelled before workers process items", async () => {
    let loadingMarkedCount = 0;

    const loadingState: Record<string, boolean> = {};

    const result = await loadProjectListPreviews({
      existing: {},
      projects: [makeProject("a"), makeProject("b")],
      isCancelled: () => loadingMarkedCount >= 2,
      onItemLoading: (projectId, loading) => {
        if (loading) {
          loadingMarkedCount += 1;
          loadingState[projectId] = true;
        } else {
          delete loadingState[projectId];
        }
      },
      onItemLoaded: vi.fn(),
    });

    expect(fetchProjectThumbBlob).not.toHaveBeenCalled();
    expect(loadingState).toEqual({});
    expect(result).toEqual({});
  });

  it("reports failed previews when thumb fetch fails", async () => {
    fetchProjectThumbBlob.mockRejectedValueOnce(new Error("thumb failed"));

    const onItemFailed = vi.fn();

    const result = await loadProjectListPreviews({
      existing: {},
      projects: [makeProject("failed")],
      isCancelled: () => false,
      onItemFailed,
      onItemLoading: vi.fn(),
      onItemLoaded: vi.fn(),
    });

    expect(onItemFailed).toHaveBeenCalledWith("failed");
    expect(result.failed).toBeUndefined();
  });

  it("polls while the project thumb is not ready, then loads it", async () => {
    vi.useFakeTimers();

    fetchProjectThumbBlob
      .mockRejectedValueOnce(
        new ApiRequestError("Project thumbnail is not ready yet", 404, {
          code: API_ERROR.PROJECT_THUMB_NOT_READY,
        }),
      )
      .mockResolvedValueOnce(new Blob(["ready"], { type: "image/webp" }));

    const onItemLoaded = vi.fn();
    const onItemFailed = vi.fn();

    const loadPromise = loadProjectListPreviews({
      existing: {},
      projects: [makeProject("pending")],
      isCancelled: () => false,
      onItemLoaded,
      onItemFailed,
      onItemLoading: vi.fn(),
    });

    await vi.advanceTimersByTimeAsync(2000);

    const result = await loadPromise;

    expect(fetchProjectThumbBlob).toHaveBeenCalledTimes(2);
    expect(onItemLoaded).toHaveBeenCalledWith("pending", expect.any(String));
    expect(onItemFailed).not.toHaveBeenCalled();
    expect(result.pending).toBeTruthy();

    vi.useRealTimers();
  });

  it("reuses cached preview urls keyed by thumbContentSignature", async () => {
    setProjectListPreviewUrl("cached", "sig-1", new Blob(["cached"], { type: "image/webp" }));

    const onItemLoaded = vi.fn();

    const result = await loadProjectListPreviews({
      existing: {},
      projects: [makeProject("cached", "sig-1"), makeProject("fresh")],
      isCancelled: () => false,
      onItemLoaded,
      onItemLoading: vi.fn(),
    });

    expect(fetchProjectThumbBlob).toHaveBeenCalledTimes(1);
    expect(fetchProjectThumbBlob).toHaveBeenCalledWith("fresh", null);
    expect(onItemLoaded).toHaveBeenCalledWith("cached", expect.any(String));
    expect(result.cached).toBeTruthy();
    expect(result.fresh).toBeTruthy();
  });

  it("replaces an existing preview when the project content signature changes", async () => {
    const staleUrl = setProjectListPreviewUrl("project", "old-signature", new Blob(["stale"]));

    const result = await loadProjectListPreviews({
      existing: { project: staleUrl },
      projects: [makeProject("project", "new-signature")],
      isCancelled: () => false,
      onItemLoading: vi.fn(),
    });

    expect(fetchProjectThumbBlob).toHaveBeenCalledWith("project", "new-signature");
    expect(result.project).not.toBe(staleUrl);
  });
});
