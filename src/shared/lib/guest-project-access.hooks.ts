"use client";

import { useSyncExternalStore } from "react";

import {
  type GuestProjectAccess,
  readCurrentGuestProjectAccess,
  subscribeCurrentGuestProjectAccess,
} from "./guest-project-access";

export function useCurrentGuestProjectAccess(): GuestProjectAccess | null {
  return useSyncExternalStore(subscribeCurrentGuestProjectAccess, readCurrentGuestProjectAccess, () => null);
}
