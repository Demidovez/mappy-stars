"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { readGuestProjectToken } from "@/shared/lib/guest-project-token";

type UseRequireAuthOptions = {
  projectId?: string;
};

export function useRequireAuth(options?: UseRequireAuthOptions) {
  const projectId = options?.projectId;
  const router = useRouter();
  const { session, isLoading: authLoading } = useAuth();
  const didRedirectRef = useRef(false);
  const [guestAccessResolved, setGuestAccessResolved] = useState(!projectId);
  const [hasGuestAccess, setHasGuestAccess] = useState(false);

  useLayoutEffect(() => {
    if (!projectId) {
      return;
    }

    if (session) {
      queueMicrotask(() => {
        setHasGuestAccess(false);
        setGuestAccessResolved(true);
      });

      return;
    }

    queueMicrotask(() => {
      setHasGuestAccess(Boolean(readGuestProjectToken(projectId)));
      setGuestAccessResolved(true);
    });
  }, [projectId, session]);

  const isAuthorized = Boolean(session) || hasGuestAccess;
  const isChecking = authLoading || !guestAccessResolved;

  useEffect(() => {
    if (isChecking || isAuthorized || didRedirectRef.current) {
      return;
    }

    didRedirectRef.current = true;
    toast.warning("You need to sign in to access this page");
    router.replace("/");
  }, [isAuthorized, isChecking, router]);

  return {
    isAuthorized,
    isChecking,
  };
}
