"use client";

import { useSyncExternalStore } from "react";

import { readProjectsBackToEditorProjectId, subscribeProjectsBackToEditorProjectId } from "./projects-back-to-editor";

export function useProjectsBackToEditorProjectId(): null | string {
  return useSyncExternalStore(subscribeProjectsBackToEditorProjectId, readProjectsBackToEditorProjectId, () => null);
}
