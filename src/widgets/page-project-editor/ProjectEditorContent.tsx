import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEventOnce } from "@/shared/lib/umami";
import { Button, Skeleton } from "@/shared/ui";

import { ProjectEditorLoaded } from "./ProjectEditorLoaded";

export const ProjectEditorContent = () => {
  const params = useParams();
  const router = useRouter();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const { session, isLoading: authLoading } = useAuth();
  const { t } = useLocale();
  const [guestTokenResolved, setGuestTokenResolved] = useState(false);
  const [guestToken, setGuestToken] = useState<null | string>(null);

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

  useEffect(() => {
    if (!guestTokenResolved || authLoading || session || guestToken) {
      return;
    }

    trackUmamiEventOnce("guest_auth_required");
  }, [authLoading, guestToken, guestTokenResolved, session]);

  const handleGoToAuth = useCallback(() => {
    const target = `/projects/${projectId}`;

    router.push(`/auth?redirect=${encodeURIComponent(target)}`);
  }, [router, projectId]);

  if (!projectId) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  if (authLoading || !guestTokenResolved) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
    );
  }

  if (!session && !guestToken) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="max-w-md text-muted-foreground">{t("guestProjectAuthRequired")}</p>
        <Button onClick={handleGoToAuth}>{t("auth")}</Button>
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
