"use client";

import { useEffect, useRef } from "react";

import { trackUmamiEventOnce } from "@/shared/lib/umami";

interface SectionViewTrackerProps {
  readonly children: React.ReactNode;
  readonly section: string;
}

export const SectionViewTracker = ({ children, section }: SectionViewTrackerProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          trackUmamiEventOnce("section_view", { section });
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [section]);

  return <div ref={ref}>{children}</div>;
};
