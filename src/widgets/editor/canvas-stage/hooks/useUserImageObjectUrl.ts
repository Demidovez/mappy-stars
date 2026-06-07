import { useEffect, useRef, useState } from "react";

import { fetchUserImageBlob } from "@/shared/api";

/**
 * Loads a user image into an object URL, refreshing when `id` / auth changes and
 * revoking the previous URL on cleanup. Returns null until loaded (or disabled).
 */
export function useUserImageObjectUrl(id: string, isAuthenticated: boolean): null | string {
  const [url, setUrl] = useState<null | string>(null);
  const blobUrlRef = useRef<null | string>(null);

  useEffect(() => {
    if (!isAuthenticated || !id) {
      queueMicrotask(() => {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }

        setUrl(null);
      });

      return;
    }

    let cancelled = false;

    const loadImage = async () => {
      try {
        const blob = await fetchUserImageBlob(id);

        if (cancelled) {
          return;
        }

        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(blob);

        blobUrlRef.current = objectUrl;
        setUrl(objectUrl);
      } catch {
        if (!cancelled) {
          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
          }

          setUrl(null);
        }
      }
    };

    void loadImage();

    return () => {
      cancelled = true;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [id, isAuthenticated]);

  return url;
}
