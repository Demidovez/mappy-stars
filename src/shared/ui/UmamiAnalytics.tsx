"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

import { useAuth } from "@/entities/user";
import { getUmamiConfig } from "@/shared/lib/umami";

const UMAMI_IDENTIFY_RETRY_MS = 200;
const UMAMI_IDENTIFY_MAX_ATTEMPTS = 25;

const UmamiIdentify = () => {
  const { isAuthenticated, session } = useAuth();
  const identifiedUserIdRef = useRef<null | string>(null);
  const identifyGenerationRef = useRef(0);

  useEffect(() => {
    if (!isAuthenticated) {
      identifiedUserIdRef.current = null;

      return;
    }

    const userId = session?.user.id;

    if (!userId || identifiedUserIdRef.current === userId) {
      return;
    }

    const generation = identifyGenerationRef.current;

    let attempts = 0;
    let timeoutId: number | undefined;

    const tryIdentify = () => {
      if (generation !== identifyGenerationRef.current || identifiedUserIdRef.current === userId) {
        return;
      }

      if (!window.umami) {
        attempts += 1;

        if (attempts < UMAMI_IDENTIFY_MAX_ATTEMPTS) {
          timeoutId = window.setTimeout(tryIdentify, UMAMI_IDENTIFY_RETRY_MS);
        }

        return;
      }

      window.umami.identify(userId);
      identifiedUserIdRef.current = userId;
    };

    tryIdentify();

    return () => {
      identifyGenerationRef.current += 1;

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [isAuthenticated, session?.user.id]);

  return null;
};

export const UmamiAnalytics = () => {
  const config = getUmamiConfig();

  if (!config) {
    return null;
  }

  return (
    <>
      <Script data-website-id={config.websiteId} defer src={`${config.host}/script.js`} strategy="afterInteractive" />
      <UmamiIdentify />
    </>
  );
};
