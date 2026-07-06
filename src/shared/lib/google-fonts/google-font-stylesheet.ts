const injectedLinkIds = new Set<string>();

export function ensureGoogleFontStylesheet(id: string, href: string): void {
  if (typeof document === "undefined") {
    return;
  }

  if (injectedLinkIds.has(id)) {
    return;
  }

  if (document.getElementById(id)) {
    injectedLinkIds.add(id);

    return;
  }

  const link = document.createElement("link");

  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
  injectedLinkIds.add(id);
}

export function waitForGoogleFontStylesheet(linkId: string, timeoutMs = 10_000): Promise<void> {
  if (typeof document === "undefined") {
    return Promise.resolve();
  }

  const link = document.getElementById(linkId);

  if (!(link instanceof HTMLLinkElement)) {
    return Promise.resolve();
  }

  if (link.sheet) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const timeoutId = window.setTimeout(resolve, timeoutMs);

    const finish = () => {
      window.clearTimeout(timeoutId);
      resolve();
    };

    link.addEventListener("load", finish, { once: true });
    link.addEventListener("error", finish, { once: true });
  });
}

/** @internal Test helper */
export function clearGoogleFontStylesheetInjectionState(): void {
  injectedLinkIds.clear();
}
