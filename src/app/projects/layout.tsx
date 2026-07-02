import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";
import { buildNoIndexMetadata } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";
import { ProjectsWorkspaceLayout } from "@/widgets/workspace";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestMetadataLocale();
  const dictionary = locale === "ru" ? ru : en;

  return buildNoIndexMetadata(locale, dictionary.projects, dictionary.emptyProjects, "/projects");
}

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <ProjectsWorkspaceLayout>{children}</ProjectsWorkspaceLayout>;
}
