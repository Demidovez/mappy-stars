import type { ProjectElementRow, ProjectRow } from "@/server/db/types";

export type ProjectWithElements = ProjectRow & { elements: ProjectElementRow[] };
