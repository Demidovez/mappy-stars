/** Shared IntersectionObserver options for the scroll-reveal section animations. */
export const SCROLL_REVEAL_OBSERVER_INIT: IntersectionObserverInit = {
  root: null,
  rootMargin: "0px 0px -10% 0px",
  threshold: 0.2,
};

export const SCROLL_REVEAL_OBSERVER_INIT_EARLY: IntersectionObserverInit = {
  root: null,
  rootMargin: "0px 0px -8% 0px",
  threshold: 0.15,
};

export const SCROLL_REVEAL_OBSERVER_INIT_LATE: IntersectionObserverInit = {
  root: null,
  rootMargin: "0px 0px -12% 0px",
  threshold: 0.25,
};

export const ASSETS = {
  /** Decorative oval around the Plus plan title (`public/pencil-line.svg`). */
  aroundLine: "/pencil-line.svg",
} as const;

/** Hero poster preview (`public/mappy-stars-poster.png`). */
export const HERO_EXAMPLE_IMAGE = "/mappy-stars-poster.png";

export const CREAM = "#f7f6f4";
export const FORM_BG = "#fdf7f1";

export const ABOUT_CONSTELLATION_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-3.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-3.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const HERO_CONSTELLATION_2_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-2.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-2.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const HERO_CONSTELLATION_1_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-1.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-1.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const RESOURCES_CONSTELLATION_LEFT_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-4.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-4.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const RESOURCES_CONSTELLATION_RIGHT_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-5.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-5.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const FAQ_CONSTELLATION_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-6.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-6.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const CONTACT_STARS_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/stars-1.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/stars-1.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const SERVICES_STARS_2_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/stars-2.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/stars-2.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";
