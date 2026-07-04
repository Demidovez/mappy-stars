"use client";

import { useParams } from "next/navigation";

import { useRequireAuth } from "@/shared/hooks/useRequireAuth";
import { DocumentTitle } from "@/shared/ui/DocumentTitle";
import { EditorSkeleton } from "@/widgets/editor/EditorSkeleton";
import { ProjectEditorContent } from "@/widgets/page-project-editor/ProjectEditorContent";
import { ProjectEditorNoSelection } from "@/widgets/page-project-editor/ProjectEditorNoSelection";

export default function ProjectEditorPage() {
  const params = useParams();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const { isAuthorized, isChecking } = useRequireAuth({ projectId });

  if (!projectId) {
    return <ProjectEditorNoSelection />;
  }

  if (isChecking || !isAuthorized) {
    return (
      <>
        <DocumentTitle title="Loading..." />
        <EditorSkeleton />
      </>
    );
  }

  return <ProjectEditorContent />;
}
