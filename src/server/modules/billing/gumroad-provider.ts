import { getGumroadConfig } from "@/server/config/gumroad";
import { BadRequestError } from "@/server/http/errors";
import * as usersService from "@/server/modules/users/users-service";

import type { CheckoutInput, CheckoutResult, PaymentProvider } from "./payment-provider";

export const gumroadProvider: PaymentProvider = {
  name: "gumroad",

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const config = getGumroadConfig();
    const user = await usersService.findById(input.userId);

    if (!user) {
      throw new BadRequestError("User not found");
    }

    const baseUrl = input.kind === "plus_plan" ? config.plusProductUrl : config.topupProductUrl;

    let checkoutBase: URL;

    try {
      checkoutBase = new URL(baseUrl);
    } catch {
      throw new BadRequestError("Invalid Gumroad product URL");
    }

    const params: Record<string, string> = {
      wanted: "true",
      email: user.email,
      [config.customFieldUserId]: input.userId,
    };

    if (input.kind === "credits_topup") {
      params.quantity = String(input.quantity);
    }

    const search = new URLSearchParams(checkoutBase.search);

    for (const [key, value] of Object.entries(params)) {
      search.set(key, value);
    }

    checkoutBase.search = search.toString();

    return {
      status: "redirect",
      redirectUrl: checkoutBase.toString(),
    };
  },
};
