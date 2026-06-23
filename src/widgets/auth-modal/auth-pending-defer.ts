import { type AuthStep } from "./auth-form-step";

const DEFERRED_PENDING_ACTION_STEPS = new Set<AuthStep>(["existingAccountNotice", "profileName"]);

export function isDeferredAuthStep(step: AuthStep): boolean {
  return DEFERRED_PENDING_ACTION_STEPS.has(step);
}

export function shouldDeferAuthPendingActions(open: boolean, step: AuthStep): boolean {
  return open && isDeferredAuthStep(step);
}
