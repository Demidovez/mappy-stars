import { Checkout, type CheckoutOptions } from "@freemius/checkout";

import type { FreemiusCheckoutOptions } from "@/shared/api/client";

/** 1×1 transparent GIF — suppresses Freemius spinner if overlay CSS has not loaded yet. */
const TRANSPARENT_LOADING_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

interface FreemiusCheckoutCredentials {
  productId: string;
  publicKey: string;
}

/**
 * Build a Freemius overlay handler from server-serialized checkout data.
 *
 * @freemius/checkout constructor: (options, recoverCart?, baseUrl?)
 * - cart=false — disable cart abandonment recovery emails (users are already logged in)
 * - recoverCart=false — do not auto-reopen an abandoned cart from URL query params
 * - baseUrl — from checkout.serialize().baseUrl (sandbox vs production iframe host)
 */
export function createFreemiusCheckoutHandler(
  payload: FreemiusCheckoutOptions,
  credentials: FreemiusCheckoutCredentials,
): Checkout {
  const { plugin_id: _pluginId, ...serverOptions } = payload.options;

  const options = {
    ...serverOptions,
    product_id: credentials.productId,
    public_key: credentials.publicKey,
    fullscreen: false,
    cart: false,
    loadingImageUrl: TRANSPARENT_LOADING_IMAGE,
    loadingImageAlt: "",
  } as CheckoutOptions;

  return new Checkout(options, false, payload.baseUrl);
}
