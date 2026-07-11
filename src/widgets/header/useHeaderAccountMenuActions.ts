"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { toast } from "sonner";

import { createProject } from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { saveEditorBeforeNavigation } from "@/shared/lib/editor-navigation-save";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { trackUmamiEvent } from "@/shared/lib/umami";

import type { PlusCheckoutOutcome } from "@/shared/hooks/usePlusCheckout";

type UseHeaderAccountMenuActionsOptions = {
  analyticsSource: string;
  createPending: boolean;
  hasPlusPlan: boolean;
  plusCheckoutInProgress: boolean;
  closeAccountMenu: () => void;
  onLogout: () => void;
  setBuyCreditsOpen: (open: boolean) => void;
  setCreatePending: (pending: boolean) => void;
  setLogoutOpen: (open: boolean) => void;
  setPlusAlreadyActiveOpen: (open: boolean) => void;
  setProjectsPlusUpgradeOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  startPlusCheckout: () => Promise<PlusCheckoutOutcome>;
};

export function useHeaderAccountMenuActions({
  analyticsSource,
  closeAccountMenu,
  createPending,
  hasPlusPlan,
  onLogout,
  plusCheckoutInProgress,
  setBuyCreditsOpen,
  setCreatePending,
  setLogoutOpen,
  setPlusAlreadyActiveOpen,
  setProjectsPlusUpgradeOpen,
  setSettingsOpen,
  startPlusCheckout,
}: UseHeaderAccountMenuActionsOptions) {
  const router = useRouter();

  const handleOpenProjects = useCallback(async () => {
    try {
      await saveEditorBeforeNavigation();
      router.push("/projects");
    } catch {
      // The editor save surfaces its own retry toast; keep the current page open.
    }
  }, [router]);

  const handleOpenProjectsSelect = useCallback(() => {
    void handleOpenProjects();
  }, [handleOpenProjects]);

  const handleCreateProject = useCallback(async () => {
    if (createPending) {
      return;
    }

    trackUmamiEvent("create_project_click", { source: analyticsSource });
    setCreatePending(true);

    try {
      const project = await createProject();

      try {
        window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
      } catch {
        // ignore quota / private mode
      }

      trackUmamiEvent("project_created", { mode: "auth" });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      trackUmamiEvent("project_create_failed", { mode: "auth" });

      if (!hasPlusPlan && isProjectQuotaExceededError(err)) {
        closeAccountMenu();
        setProjectsPlusUpgradeOpen(true);

        return;
      }

      toast.error(resolveApiErrorMessage(err, "Could not create the project"), {
        description: resolveApiErrorDescription(err, "Could not create the project"),
      });
    } finally {
      setCreatePending(false);
    }
  }, [
    analyticsSource,
    closeAccountMenu,
    createPending,
    hasPlusPlan,
    router,
    setCreatePending,
    setProjectsPlusUpgradeOpen,
  ]);

  const handleGetPlusPlanCheckout = useCallback(async () => {
    const outcome = await startPlusCheckout();

    if (outcome === "already_active") {
      closeAccountMenu();
      setPlusAlreadyActiveOpen(true);
    }
  }, [closeAccountMenu, setPlusAlreadyActiveOpen, startPlusCheckout]);

  const handleBillingMenuSelect = useCallback(
    (event: Event) => {
      if (hasPlusPlan) {
        closeAccountMenu();
        window.setTimeout(() => {
          setBuyCreditsOpen(true);
        }, 0);

        return;
      }

      event.preventDefault();

      if (plusCheckoutInProgress) {
        return;
      }

      trackUmamiEvent("pricing_plus_click", { source: analyticsSource });
      void handleGetPlusPlanCheckout();
    },
    [
      analyticsSource,
      closeAccountMenu,
      handleGetPlusPlanCheckout,
      hasPlusPlan,
      plusCheckoutInProgress,
      setBuyCreditsOpen,
    ],
  );

  const handleOpenBuyCredits = useCallback(() => {
    window.setTimeout(() => {
      setBuyCreditsOpen(true);
    }, 0);
  }, [setBuyCreditsOpen]);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, [setSettingsOpen]);

  const handleOpenLogout = useCallback(() => {
    setLogoutOpen(true);
  }, [setLogoutOpen]);

  const handleConfirmLogout = useCallback(() => {
    onLogout();
  }, [onLogout]);

  const handleCreateProjectSelect = useCallback(() => {
    void handleCreateProject();
  }, [handleCreateProject]);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
  }, []);

  return {
    handleBillingMenuSelect,
    handleCloseAutoFocus,
    handleConfirmLogout,
    handleCreateProjectSelect,
    handleOpenBuyCredits,
    handleOpenLogout,
    handleOpenProjects: handleOpenProjectsSelect,
    handleOpenSettings,
  };
}
