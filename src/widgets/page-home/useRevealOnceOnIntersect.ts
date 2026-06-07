import { type RefObject, useEffect } from "react";

/** Reveals a section once when it first scrolls into view, then stops observing. */
export function useRevealOnceOnIntersect<T extends Element>(
  ref: RefObject<null | T>,
  setVisible: (visible: true) => void,
  observerInit: IntersectionObserverInit,
): void {
  useEffect(() => {
    const el = ref.current;

    if (!el) {
      return;
    }

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();

          return;
        }
      }
    }, observerInit);

    io.observe(el);

    return () => io.disconnect();
  }, [ref, setVisible, observerInit]);
}
