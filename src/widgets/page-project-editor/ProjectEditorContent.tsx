import { useParams, usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { syncProjectsBackToEditorPath } from "@/shared/lib/projects-back-to-editor";
import { DocumentTitle } from "@/shared/ui/DocumentTitle";
import { EditorSkeleton } from "@/widgets/editor/EditorSkeleton";

import { ProjectEditorLoaded } from "./ProjectEditorLoaded";
import { ProjectEditorNoSelection } from "./ProjectEditorNoSelection";

export const ProjectEditorContent = () => {
  const params = useParams();
  const pathname = usePathname();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const { isLoading: isAuthLoading, session } = useAuth();
  const [guestTokenResolved, setGuestTokenResolved] = useState(false);
  const [guestToken, setGuestToken] = useState<null | string>(null);

  useLayoutEffect(() => {
    syncProjectsBackToEditorPath(pathname);
  }, [pathname]);

  useLayoutEffect(() => {
    if (!projectId || isAuthLoading) {
      return;
    }

    if (session) {
      queueMicrotask(() => {
        setGuestToken(null);
        setGuestTokenResolved(true);
      });

      return;
    }

    queueMicrotask(() => {
      setGuestToken(readGuestProjectToken(projectId));
      setGuestTokenResolved(true);
    });
  }, [isAuthLoading, projectId, session]);

  if (!projectId) {
    return <ProjectEditorNoSelection />;
  }

  if (isAuthLoading || !guestTokenResolved) {
    return (
      <>
        <DocumentTitle title="Loading..." />
        <EditorSkeleton />
      </>
    );
  }

  return <ProjectEditorLoaded guestAccessToken={guestToken} projectId={projectId} />;
};
