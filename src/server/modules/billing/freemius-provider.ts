import { getFreemiusConfig, isFreemiusSandbox } from "@/server/config/freemius";
import { BadRequestError } from "@/server/http/errors";
import { getFreemius } from "@/server/lib/freemius";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import type { CheckoutInput, CheckoutResult, PaymentProvider } from "./payment-provider";

export const freemiusProvider: PaymentProvider = {
  name: "freemius",

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const config = getFreemiusConfig();
    const user = await usersService.findById(input.userId);

    if (!user) {
      throw new BadRequestError(API_ERROR.BILLING_USER_NOT_FOUND);
    }

    const freemius = getFreemius();

    const checkout = await freemius.checkout.create({
      user: { email: user.email, name: user.displayName ?? undefined },
      isSandbox: isFreemiusSandbox(),
    });

    if (input.kind === "plus_plan") {
      checkout.setPlan(config.plusPlanId).setBillingCycle("lifetime").setQuota(1);

      if (input.pricingId) {
        checkout.setPricing(input.pricingId);
      }
    } else if (input.pricingId) {
      checkout.setPlan(config.topupPlanId).setBillingCycle("lifetime").setPricing(input.pricingId);
    } else {
      checkout.setPlan(config.topupPlanId).setBillingCycle("lifetime").setQuota(input.quantity);
    }

    checkout.setUser({ email: user.email, name: user.displayName ?? undefined }, true);

    return {
      status: "overlay",
      checkoutOptions: checkout.serialize(),
      freemiusClient: {
        productId: config.productId,
        publicKey: config.publicKey,
      },
    };
  },
};
