import { MARKETING_HEADER_SCROLL_COMPACT_ENTER } from "./marketing-layout";

/** Runs before React paint so compact header matches scroll position on reload. */
export const MarketingHeaderCompactBootstrap = () => (
  <script
    blocking="render"
    dangerouslySetInnerHTML={{
      __html: `(function(){function a(){try{var y=window.scrollY||document.documentElement.scrollTop||0;document.documentElement.dataset.marketingHeaderCompact=y>${MARKETING_HEADER_SCROLL_COMPACT_ENTER}?"true":"false";}catch(e){}}a();document.addEventListener("DOMContentLoaded",a);window.addEventListener("pageshow",a);window.addEventListener("load",a);})();`,
    }}
  />
);
