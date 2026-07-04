/**
 * Keyboard skip-link: the first focusable element on a page, letting keyboard/screen-reader
 * users jump past the header/nav straight to the main content (WCAG 2.4.1). Visually hidden
 * until focused. Pair with a `<main id={targetId}>` landmark.
 */
export const SkipToContent = ({ targetId = "main-content" }: { targetId?: string }) => {
  return (
    <a
      className="sr-only rounded-md bg-[#00373e] px-4 py-2 text-sm font-semibold text-[#f7f6f4] focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-100"
      href={`#${targetId}`}
    >
      Skip to main content
    </a>
  );
};
