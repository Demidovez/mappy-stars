"use client";

import { useCallback, useEffect, useRef } from "react";

import { type BillingBaseline, useAuth } from "@/entities/user";
import { usePurchaseReturn } from "@/widgets/editor/hooks/usePurchaseReturn";

/** Shows post-Gumroad toast and polls profile on any page with ?purchase=success. */
export const PurchaseReturnListener = () => {
  const { session, isLoading, syncBillingState } = useAuth();
  const baselineRef = useRef<BillingBaseline | null>(null);
  const sessionUserId = session?.user.id;

  useEffect(() => {
    baselineRef.current = null;
  }, [sessionUserId]);

  const onCreditsUpdated = useCallback(async (): Promise<boolean> => {
    if (isLoading) {
      return false;
    }

    if (!session) {
      return true;
    }

    if (baselineRef.current && baselineRef.current.userId !== session.user.id) {
      return true;
    }

    baselineRef.current ??= {
      userId: session.user.id,
      credits: session.user.credits,
      currentTier: session.user.subscriptionTier,
    };

    return syncBillingState(baselineRef.current);
  }, [isLoading, session, syncBillingState]);

  usePurchaseReturn({ onCreditsUpdated });

  return null;
};
