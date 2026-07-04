import { notFound } from "next/navigation";

import { isValidAppwriteId } from "@/server/http/uuid";
import { loadProjectById } from "@/server/modules/projects/project-repository";
import { buildNoIndexMetadata } from "@/shared/lib/site-metadata";

import type { Metadata } from "next";
import type { ReactNode } from "react";

type ProjectEditorLayoutProps = {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
};

export async function generateMetadata({ params }: Pick<ProjectEditorLayoutProps, "params">): Promise<Metadata> {
  const { projectId } = await params;

  return buildNoIndexMetadata("Editor", "You have no projects yet", `/projects/${projectId}`);
}

export default async function ProjectEditorLayout({ children, params }: ProjectEditorLayoutProps) {
  const { projectId } = await params;

  if (!isValidAppwriteId(projectId)) {
    notFound();
  }

  const project = await loadProjectById(projectId);

  if (!project) {
    notFound();
  }

  return children;
}
