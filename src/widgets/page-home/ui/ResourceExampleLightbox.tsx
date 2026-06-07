/* eslint-disable @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */
import { useEffect } from "react";

import { lockDocumentScroll } from "../lock-document-scroll";

type ResourceExampleLightboxProps = {
  closeLabel: string;
  src: null | string;
  onClose: () => void;
};

export const ResourceExampleLightbox = ({ src, onClose, closeLabel }: ResourceExampleLightboxProps) => {
  useEffect(() => {
    if (!src) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);

    const unlockScroll = lockDocumentScroll();

    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div aria-modal="true" className="fixed inset-0 z-100" role="dialog">
      <button
        aria-label={closeLabel}
        className="resource-lightbox-backdrop-in absolute inset-0 bg-black/70"
        onClick={onClose}
        type="button"
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 pt-16 sm:p-6 sm:pt-20">
        <img
          alt=""
          className="resource-lightbox-image-in pointer-events-auto max-h-[min(92vh,calc(100vw-2rem))] max-w-full object-contain shadow-2xl"
          src={src}
        />
      </div>
      <button
        aria-label={closeLabel}
        className="resource-lightbox-close-in absolute right-3 top-3 z-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
        onClick={onClose}
        type="button"
      >
        <svg aria-hidden className="h-6 w-6" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        </svg>
      </button>
    </div>
  );
};
