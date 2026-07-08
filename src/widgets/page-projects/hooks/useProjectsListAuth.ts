import { useCallback } from "react";

import { useAuthModal } from "@/widgets/auth-modal";

export function useProjectsListAuth(sessionUserId: string | undefined) {
  const { openAuthModal } = useAuthModal();

  const runWithAuth = useCallback(
    (action: () => Promise<void> | void) => {
      if (sessionUserId) {
        void action();

        return;
      }

      openAuthModal({ onSuccess: action });
    },
    [openAuthModal, sessionUserId],
  );

  return { runWithAuth };
}
