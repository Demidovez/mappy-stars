import { Checkout, type CheckoutOptions } from "@freemius/checkout";

import type { FreemiusCheckoutOptions } from "@/shared/api/client";

interface FreemiusCheckoutCredentials {
  productId: string;
  publicKey: string;
}

/**
 * Build a Freemius overlay handler from server-serialized checkout data.
 *
 * @freemius/checkout constructor: (options, recoverCart?, baseUrl?)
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
  } as CheckoutOptions;

  return new Checkout(options, false, payload.baseUrl);
}
