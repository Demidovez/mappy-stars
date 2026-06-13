import { cookies } from "next/headers";

import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { buildNoIndexMetadata, resolveRequestLocale } from "@/shared/lib/site-metadata";

import type { Metadata } from "next";
import type { ReactNode } from "react";

type ProjectEditorLayoutProps = {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
};

export async function generateMetadata({ params }: Pick<ProjectEditorLayoutProps, "params">): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);
  const dictionary = locale === "ru" ? ru : en;
  const { projectId } = await params;

  return buildNoIndexMetadata(locale, dictionary.editor, dictionary.emptyProjects, `/projects/${projectId}`);
}

export default function ProjectEditorLayout({ children }: ProjectEditorLayoutProps) {
  return children;
}
