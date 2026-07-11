"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { type ProjectSummary } from "@/shared/api";

import {
  buildProjectListPreviewMap,
  releaseDetachedProjectListPreviewUrls,
  syncProjectListPreviewCache,
} from "../projects-list-preview-cache";
import { loadProjectListPreviews } from "../projects-list-preview-loader";

type UseProjectsListPreviewsParams = {
  projects: ProjectSummary[];
};

export function useProjectsListPreviews({ projects }: UseProjectsListPreviewsParams) {
  const [previewById, setPreviewById] = useState<Record<string, string>>({});
  const [previewLoadingIds, setPreviewLoadingIds] = useState<Record<string, boolean>>({});
  const [previewFailedIds, setPreviewFailedIds] = useState<Record<string, boolean>>({});
  const previewRef = useRef<Record<string, string>>({});
  const isProjectsEmpty = projects.length === 0;
  const [wasProjectsEmpty, setWasProjectsEmpty] = useState(isProjectsEmpty);

  if (isProjectsEmpty !== wasProjectsEmpty) {
    setWasProjectsEmpty(isProjectsEmpty);

    if (isProjectsEmpty) {
      setPreviewById({});
      setPreviewLoadingIds({});
      setPreviewFailedIds({});
    }
  }

  const syncPreviewMap = useCallback((next: Record<string, string>) => {
    releaseDetachedProjectListPreviewUrls(previewRef.current);
    previewRef.current = next;
    setPreviewById(next);
  }, []);

  useEffect(() => {
    syncProjectListPreviewCache(projects);

    if (projects.length === 0) {
      releaseDetachedProjectListPreviewUrls(previewRef.current);
      previewRef.current = {};

      return;
    }

    const cached = buildProjectListPreviewMap(projects);

    if (Object.keys(cached).length > 0) {
      syncPreviewMap({ ...previewRef.current, ...cached });
    }

    let cancelled = false;

    const loadPreviews = async () => {
      const next = await loadProjectListPreviews({
        projects,
        existing: previewRef.current,
        isCancelled: () => cancelled,
        onItemLoaded: (projectId, url) => {
          if (cancelled) {
            return;
          }

          previewRef.current = { ...previewRef.current, [projectId]: url };
          setPreviewById((current) => ({ ...current, [projectId]: url }));
        },
        onItemFailed: (projectId) => {
          if (cancelled) {
            return;
          }

          setPreviewFailedIds((current) => ({ ...current, [projectId]: true }));
        },
        onItemLoading: (projectId, loading) => {
          if (cancelled) {
            return;
          }

          if (loading) {
            setPreviewFailedIds((current) => {
              if (!current[projectId]) {
                return current;
              }

              const updated = { ...current };

              delete updated[projectId];

              return updated;
            });
            setPreviewLoadingIds((current) => ({ ...current, [projectId]: true }));

            return;
          }

          setPreviewLoadingIds((current) => {
            const updated = { ...current };

            delete updated[projectId];

            return updated;
          });
        },
      });

      if (!cancelled) {
        syncPreviewMap(next);
      }
    };

    void loadPreviews();

    return () => {
      cancelled = true;
    };
  }, [projects, syncPreviewMap]);

  useEffect(
    () => () => {
      releaseDetachedProjectListPreviewUrls(previewRef.current);
      previewRef.current = {};
    },
    [],
  );

  return {
    previewById,
    previewFailedIds,
    previewLoadingIds,
  };
}
