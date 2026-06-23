import { useParams, usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { syncProjectsBackToEditorPath } from "@/shared/lib/projects-back-to-editor";
import { Skeleton } from "@/shared/ui";

import { ProjectEditorLoaded } from "./ProjectEditorLoaded";

export const ProjectEditorContent = () => {
  const params = useParams();
  const pathname = usePathname();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const { session } = useAuth();
  const { t } = useLocale();
  const [guestTokenResolved, setGuestTokenResolved] = useState(false);
  const [guestToken, setGuestToken] = useState<null | string>(null);

  useLayoutEffect(() => {
    syncProjectsBackToEditorPath(pathname);
  }, [pathname]);

  useLayoutEffect(() => {
    if (!projectId) {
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
  }, [projectId, session]);

  if (!projectId) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  if (!guestTokenResolved) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
    );
  }

  return (
    <ProjectEditorLoaded
      guestAccessToken={guestToken}
      key={`${projectId}-${session?.user.id ?? "guest"}`}
      projectId={projectId}
    />
  );
};
