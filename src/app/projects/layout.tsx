import { buildNoIndexMetadata } from "@/shared/lib/site-metadata";
import { ProjectsWorkspaceLayout } from "@/widgets/workspace";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export function generateMetadata(): Metadata {
  return buildNoIndexMetadata("Projects", "You have no projects yet", "/projects");
}

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <ProjectsWorkspaceLayout>{children}</ProjectsWorkspaceLayout>;
}
