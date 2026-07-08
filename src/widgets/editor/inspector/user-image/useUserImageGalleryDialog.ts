import { useCallback, useState } from "react";

import { useAuthModal } from "@/widgets/auth-modal";

import type { ApiUser } from "@/shared/api/types";

type UseUserImageGalleryDialogParams = {
  user: ApiUser | null;
  onBeforeOpen?: () => void;
};

/** Opens the user image gallery, or the auth modal first when the user is not signed in. */
export function useUserImageGalleryDialog({ onBeforeOpen, user }: UseUserImageGalleryDialogParams) {
  const { openAuthModal } = useAuthModal();
  const [galleryOpen, setGalleryOpen] = useState(false);

  const openGalleryDialog = useCallback(() => {
    onBeforeOpen?.();
    setGalleryOpen(true);
  }, [onBeforeOpen]);

  const handleOpenGallery = useCallback(() => {
    if (!user) {
      openAuthModal({ onSuccess: openGalleryDialog });

      return;
    }

    openGalleryDialog();
  }, [openAuthModal, openGalleryDialog, user]);

  return {
    galleryOpen,
    handleOpenGallery,
    setGalleryOpen,
  };
}
