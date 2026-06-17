"use client";

import { useAuth } from "@/entities/user";
import { usePurchaseReturn } from "@/widgets/editor/hooks/usePurchaseReturn";

/** Shows post-Gumroad toast and polls profile on any page with ?purchase=success. */
export const PurchaseReturnListener = () => {
  const { refreshProfile } = useAuth();

  usePurchaseReturn({ onCreditsUpdated: refreshProfile });

  return null;
};
