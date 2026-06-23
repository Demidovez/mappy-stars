"use client";

import { useEffect } from "react";

import { useAuth } from "@/entities/user";
import { consumeAndRunAuthPendingAction, readAuthPendingAction } from "@/shared/lib/auth-pending-action";

import { useAuthModal } from "./auth-modal-context";

export const AuthPendingActionRunner = () => {
  const { isLoading, session } = useAuth();
  const { shouldDeferPendingActions } = useAuthModal();

  useEffect(() => {
    if (isLoading || !session || shouldDeferPendingActions || !readAuthPendingAction()) {
      return;
    }

    void consumeAndRunAuthPendingAction();
  }, [isLoading, session, shouldDeferPendingActions]);

  return null;
};
