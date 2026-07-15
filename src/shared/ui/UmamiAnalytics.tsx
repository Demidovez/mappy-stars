"use client";

import Script from "next/script";

import { getUmamiConfig } from "@/shared/lib/umami";

import { UmamiIdentify } from "./UmamiIdentify";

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
