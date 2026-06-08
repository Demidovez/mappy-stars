import type { ProjectElementRow, ProjectRow } from "@/server/db/schema";

export type ProjectWithElements = ProjectRow & { elements: ProjectElementRow[] };
