import { Freemius } from "@freemius/sdk";

import { getFreemiusConfig } from "@/server/config/freemius";

let freemiusClient: Freemius | null = null;

export function getFreemius(): Freemius {
  if (freemiusClient) {
    return freemiusClient;
  }

  const config = getFreemiusConfig();

  freemiusClient = new Freemius({
    productId: config.productId,
    apiKey: config.apiKey,
    secretKey: config.secretKey,
    publicKey: config.publicKey,
  });

  return freemiusClient;
}
