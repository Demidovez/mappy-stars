"use client";

import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { lockDocumentScroll } from "@/shared/lib/lock-document-scroll";
import { cn } from "@/shared/lib/utils";

type ImagePreviewLightboxProps = {
  closeLabel: string;
  src: null | string;
  alt?: string;
  className?: string;
  onClose: () => void;
};

const FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export const ImagePreviewLightbox = ({
  src,
  onClose,
  closeLabel,
  alt = "Enlarged preview",
  className,
}: ImagePreviewLightboxProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleOverlayPointerDown = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleImagePointerDown = useCallback((event: React.PointerEvent<HTMLImageElement>) => {
    event.stopPropagation();
  }, []);

  useEffect(() => {
    if (!src) {
      return;
    }

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusTarget = window.matchMedia("(max-width: 767px)").matches ? closeButtonRef.current : containerRef.current;

    focusTarget?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();

        return;
      }

      if (e.key !== "Tab" || !containerRef.current) {
        return;
      }

      const focusables = Array.from(containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (!first || !last) {
        return;
      }

      const active = document.activeElement;

      if (e.shiftKey && (active === first || !containerRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !containerRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);

    const unlockScroll = lockDocumentScroll();

    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
      previouslyFocused?.focus();
    };
  }, [src, onClose]);

  if (!src || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      aria-modal="true"
      className={cn("fixed inset-0 z-100 pointer-events-auto outline-none", className)}
      ref={containerRef}
      role="dialog"
      tabIndex={-1}
    >
      <div
        className="absolute inset-0 flex items-center justify-center bg-black/70 p-4 pt-16 sm:p-6 sm:pt-20"
        onPointerDown={handleOverlayPointerDown}
        role="presentation"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={alt}
          className="resource-lightbox-image-in max-h-[min(92vh,calc(100vw-2rem))] max-w-full object-contain shadow-2xl"
          onPointerDown={handleImagePointerDown}
          src={src}
        />
      </div>
      <button
        aria-label={closeLabel}
        className="resource-lightbox-close-in absolute right-3 top-3 z-1 hidden h-11 w-11 max-md:flex cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
        onClick={onClose}
        ref={closeButtonRef}
        type="button"
      >
        <svg aria-hidden className="h-6 w-6" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        </svg>
      </button>
    </div>,
    document.body,
  );
};
