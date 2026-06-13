import { cookies } from "next/headers";

import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { buildNoIndexMetadata, resolveRequestLocale } from "@/shared/lib/site-metadata";
import { ProjectsWorkspaceLayout } from "@/widgets/workspace";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);
  const dictionary = locale === "ru" ? ru : en;

  return buildNoIndexMetadata(locale, dictionary.projects, dictionary.emptyProjects, "/projects");
}

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <ProjectsWorkspaceLayout>{children}</ProjectsWorkspaceLayout>;
}
