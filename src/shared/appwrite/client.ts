"use client";

import { Account, Client } from "appwrite";

let browserClient: Client | null = null;
let browserAccount: Account | null = null;

function getAppwritePublicConfig(): { endpoint: string; projectId: string } {
  // Next.js only inlines NEXT_PUBLIC_* with static property access (not process.env[name]).
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT?.trim();
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID?.trim();

  if (!endpoint) {
    throw new Error("NEXT_PUBLIC_APPWRITE_ENDPOINT is not configured");
  }

  if (!projectId) {
    throw new Error("NEXT_PUBLIC_APPWRITE_PROJECT_ID is not configured");
  }

  return { endpoint, projectId };
}

export function getAppwriteBrowserClient(): Client {
  const { endpoint, projectId } = getAppwritePublicConfig();

  browserClient ??= new Client().setEndpoint(endpoint).setProject(projectId);

  return browserClient;
}

export function getAppwriteAccount(): Account {
  browserAccount ??= new Account(getAppwriteBrowserClient());

  return browserAccount;
}
