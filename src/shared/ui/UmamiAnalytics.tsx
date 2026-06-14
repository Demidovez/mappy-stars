"use client";

import Script from "next/script";
import { useEffect } from "react";

import { useAuth } from "@/entities/user";
import { getUmamiConfig } from "@/shared/lib/umami";

const UmamiIdentify = () => {
  const { isAuthenticated, session } = useAuth();

  useEffect(() => {
    const userId = session?.user.id;

    if (!isAuthenticated || !userId) {
      return;
    }

    window.umami?.identify({ id: userId });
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
