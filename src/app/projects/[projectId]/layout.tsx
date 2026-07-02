import { notFound } from "next/navigation";

import { isValidAppwriteId } from "@/server/http/uuid";
import { loadProjectById } from "@/server/modules/projects/project-repository";
import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";
import { buildNoIndexMetadata } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";

import type { Metadata } from "next";
import type { ReactNode } from "react";

type ProjectEditorLayoutProps = {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
};

export async function generateMetadata({ params }: Pick<ProjectEditorLayoutProps, "params">): Promise<Metadata> {
  const locale = await resolveRequestMetadataLocale();
  const dictionary = locale === "ru" ? ru : en;
  const { projectId } = await params;

  return buildNoIndexMetadata(locale, dictionary.editor, dictionary.emptyProjects, `/projects/${projectId}`);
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
