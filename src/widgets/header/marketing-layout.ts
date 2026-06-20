import { cn } from "@/shared/lib/utils";

export { CREAM as MARKETING_CREAM } from "@/widgets/page-home/constants";

/** Scroll past ~expanded header before compact — must exceed layout shrink (~59px on desktop). */
export const MARKETING_HEADER_SCROLL_COMPACT_ENTER = 100;

/** Expand again only near the top — hysteresis prevents scroll/layout feedback loops. */
export const MARKETING_HEADER_SCROLL_COMPACT_EXIT = 8;

export const MARKETING_HEADER_COMPACT_DATASET = "marketingHeaderCompact";

export function readMarketingHeaderCompactFromDocument(): boolean {
  if (typeof document === "undefined") {
    return false;
  }

  return document.documentElement.dataset[MARKETING_HEADER_COMPACT_DATASET] === "true";
}

export function resolveMarketingHeaderCompactFromScroll(scrollY: number, isCompact: boolean): boolean {
  if (isCompact) {
    return scrollY > MARKETING_HEADER_SCROLL_COMPACT_EXIT;
  }

  return scrollY > MARKETING_HEADER_SCROLL_COMPACT_ENTER;
}

/** Matches bootstrap script + scroll hysteresis for the first React render (no layout-effect flash). */
export function getInitialMarketingHeaderCompact(): boolean {
  if (typeof window === "undefined") {
    return readMarketingHeaderCompactFromDocument();
  }

  const fromDocument = readMarketingHeaderCompactFromDocument();

  return resolveMarketingHeaderCompactFromScroll(window.scrollY, fromDocument);
}

export function writeMarketingHeaderCompactToDocument(isCompact: boolean): void {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.dataset[MARKETING_HEADER_COMPACT_DATASET] = isCompact ? "true" : "false";
}

export const MARKETING_HEADER_SHELL_PADDING_EXPANDED = "pt-[max(1.5rem,env(safe-area-inset-top))]";
export const MARKETING_HEADER_SHELL_PADDING_COMPACT = "pt-[env(safe-area-inset-top,0px)]";

export const MARKETING_HEADER_SCROLL_PT = "scroll-pt-[calc(3.5rem+env(safe-area-inset-top,0px))]";

export const MARKETING_HEADER_TRANSITION_MS = 300;

export const MARKETING_HEADER_INNER_BASE_CLASS = "flex items-center overflow-visible";

export const MARKETING_HEADER_INNER_EXPANDED_CLASS = "h-[91px]";

export const MARKETING_HEADER_INNER_COMPACT_CLASS = "h-14";

export const MARKETING_HEADER_LAYOUT_TRANSITION =
  "motion-safe:transition-[height,padding] motion-safe:duration-300 motion-safe:ease-out";

export const MARKETING_HEADER_TRANSITION =
  "motion-safe:transition-[font-size,line-height] motion-safe:duration-300 motion-safe:ease-out";

const MARKETING_HEADER_TITLE_BASE = "font-heading-latin font-bold tracking-[0.5px] text-[#00373e]";
const MARKETING_HEADER_TITLE_MOBILE_EXPANDED = "text-[28px] leading-tight";
const MARKETING_HEADER_TITLE_MOBILE_COMPACT = "text-[22px] leading-tight";
const MARKETING_HEADER_TITLE_DESKTOP_EXPANDED = "lg:text-[50px] lg:leading-tight lg:capitalize";
const MARKETING_HEADER_TITLE_DESKTOP_COMPACT = "lg:text-[28px] lg:leading-tight lg:capitalize";

export function marketingHeaderRowClass(className?: string) {
  return cn("relative flex h-full w-full items-center justify-between gap-4 overflow-visible", className);
}

export function marketingBrandTitleClass(isCompact: boolean, className?: string) {
  return cn(
    MARKETING_HEADER_TITLE_BASE,
    MARKETING_HEADER_TRANSITION,
    isCompact ? MARKETING_HEADER_TITLE_MOBILE_COMPACT : MARKETING_HEADER_TITLE_MOBILE_EXPANDED,
    isCompact ? MARKETING_HEADER_TITLE_DESKTOP_COMPACT : MARKETING_HEADER_TITLE_DESKTOP_EXPANDED,
    className,
  );
}

const MARKETING_HEADER_AUTH_BUTTON_BASE =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-white font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/6";

export function marketingHeaderAuthButtonClass(isCompact: boolean, className?: string) {
  return cn(
    MARKETING_HEADER_AUTH_BUTTON_BASE,
    MARKETING_HEADER_LAYOUT_TRANSITION,
    isCompact ? "h-9 min-w-[104px] px-6 text-base" : "h-[48px] min-w-[120px] px-8 text-[18px]",
    className,
  );
}

export function marketingHeaderAuthPlaceholderClass(isCompact: boolean) {
  return cn(
    "inline-flex shrink-0",
    MARKETING_HEADER_LAYOUT_TRANSITION,
    isCompact ? "h-9 min-w-[104px]" : "h-[48px] min-w-[120px]",
  );
}
