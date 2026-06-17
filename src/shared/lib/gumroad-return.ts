const GUMROAD_RETURN_PATH_KEY = "mappy_stars_gumroad_return";

/** Fixed Gumroad redirect target — set on both products in Gumroad Content → Redirect URL. */
export const GUMROAD_PURCHASE_RETURN_PATH = "/purchase/return?purchase=success";

export function saveGumroadReturnPath(): void {
  if (typeof window === "undefined") {
    return;
  }

  const path = window.location.pathname + window.location.search + window.location.hash;

  sessionStorage.setItem(GUMROAD_RETURN_PATH_KEY, path);
}

export function consumeGumroadReturnPath(): null | string {
  if (typeof window === "undefined") {
    return null;
  }

  const saved = sessionStorage.getItem(GUMROAD_RETURN_PATH_KEY);

  sessionStorage.removeItem(GUMROAD_RETURN_PATH_KEY);

  return saved;
}

export function redirectToGumroadCheckout(checkoutUrl: string): void {
  saveGumroadReturnPath();
  window.location.href = checkoutUrl;
}
