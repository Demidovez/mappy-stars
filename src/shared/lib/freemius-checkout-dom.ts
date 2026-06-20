/** Returns true when the event target is inside the Freemius overlay checkout UI. */
export function isFreemiusCheckoutTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  return Boolean(target.closest('iframe[id^="fs-checkout-page-"]') ?? target.closest('div[id^="fs-checkout-page-"]'));
}
