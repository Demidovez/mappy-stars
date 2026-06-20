import { getFreemius } from "@/server/lib/freemius";
import { revokePurchaseFromWebhook } from "@/server/modules/billing/billing-service";
import { fulfillFreemiusLicense } from "@/server/modules/billing/freemius-fulfillment";

async function handleLicenseCreated(licenseId: string): Promise<void> {
  try {
    await fulfillFreemiusLicense(licenseId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[freemius-webhook] fulfillment failed", { licenseId, message });
  }
}

async function handleLicenseDeleted(licenseId: string): Promise<void> {
  try {
    await revokePurchaseFromWebhook(licenseId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[freemius-webhook] revoke failed", { licenseId, message });
  }
}

export function createFreemiusWebhookListener() {
  const freemius = getFreemius();

  const listener = freemius.webhook.createListener({
    onError: (error) => {
      console.error("[freemius-webhook] listener error", error);

      return Promise.resolve();
    },
  });

  listener.on("license.created", async ({ data }) => {
    if (data.license_id) {
      await handleLicenseCreated(data.license_id);
    }
  });

  listener.on("license.deleted", async ({ data }) => {
    if (data.license_id) {
      await handleLicenseDeleted(data.license_id);
    }
  });

  return listener;
}
