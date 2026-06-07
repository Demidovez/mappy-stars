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

/** Asset URLs from Figma MCP export (node 2003:425); expire after ~7 days on Figma CDN. */
export const ASSETS = {
  /** Decorative stroke above the highlighted pricing CTA (`public/pencil-line.svg`). */
  aroundLine: "/pencil-line.svg",
  vector5: "https://www.figma.com/api/mcp/asset/85f56426-886e-42b5-a607-034a3042f713",
  vector6: "https://www.figma.com/api/mcp/asset/600b90c3-a1dd-416c-988b-d2914125b476",
  vector7: "https://www.figma.com/api/mcp/asset/c807bc0e-2bf1-4a1d-9e32-a334f0cd0004",
  vector8: "https://www.figma.com/api/mcp/asset/6124b8fd-171c-46f5-a55e-093432f3a29d",
} as const;

/** Poster previews in the Resources section (`public/examples/`). */
export const RESOURCE_EXAMPLE_IMAGES = [
  "/examples/example-1.png",
  "/examples/example-2.png",
  "/examples/example-3.png",
  "/examples/example-4.png",
  "/examples/example-5.png",
  "/examples/example-6.png",
  "/examples/example-7.png",
  "/examples/example-8.png",
  "/examples/example-9.png",
] as const;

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

export const FOOTER_CONSTELLATION_8_MASK =
  "block h-full w-full bg-[#efc01d] [-webkit-mask-image:url(/constellation-8.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-8.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const CONTACT_STARS_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/stars-1.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/stars-1.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

export const SERVICES_STARS_2_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/stars-2.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/stars-2.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";
