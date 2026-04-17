import { ProjectsWorkspaceLayout } from "@/widgets/workspace";

import type { ReactNode } from "react";

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <ProjectsWorkspaceLayout>{children}</ProjectsWorkspaceLayout>;
}
