function resolvePageScrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

export function scrollToPageTop(): void {
  document.documentElement.scrollIntoView({
    behavior: resolvePageScrollBehavior(),
    block: "start",
  });
}

export function scrollToPageHash(href: string): boolean {
  if (!href.startsWith("#")) {
    return false;
  }

  const section = document.getElementById(href.slice(1));

  if (!section) {
    return false;
  }

  section.scrollIntoView({
    behavior: resolvePageScrollBehavior(),
    block: "start",
  });

  window.history.pushState(null, "", href);

  return true;
}
