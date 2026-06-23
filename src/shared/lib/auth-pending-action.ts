const STORAGE_KEY = "mappy:authPendingAction";
const PENDING_ACTION_MAX_AGE_MS = 30 * 60 * 1000;

export type AuthPendingActionId = "plus_checkout";

type AuthPendingActionHandler = () => boolean | Promise<boolean | void> | void;

const handlers = new Map<AuthPendingActionId, AuthPendingActionHandler>();

let consumeInFlight: null | Promise<boolean> = null;

type StoredPendingAction = {
  actionId: AuthPendingActionId;
  createdAt: number;
};

export function isAuthPendingActionId(value: string): value is AuthPendingActionId {
  return value === "plus_checkout";
}

function parseStoredPendingAction(raw: string): null | StoredPendingAction {
  try {
    const parsed = JSON.parse(raw) as Partial<StoredPendingAction>;

    if (parsed.actionId !== "plus_checkout" || typeof parsed.createdAt !== "number") {
      return null;
    }

    if (Date.now() - parsed.createdAt > PENDING_ACTION_MAX_AGE_MS) {
      return null;
    }

    return {
      actionId: parsed.actionId,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function writeAuthPendingAction(actionId: AuthPendingActionId): void {
  if (typeof window === "undefined") {
    return;
  }

  const payload: StoredPendingAction = {
    actionId,
    createdAt: Date.now(),
  };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota / private mode
  }
}

export function restoreAuthPendingAction(actionId: null | string | undefined): void {
  if (actionId && isAuthPendingActionId(actionId)) {
    writeAuthPendingAction(actionId);
  }
}

export function readAuthPendingAction(): AuthPendingActionId | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    return parseStoredPendingAction(raw)?.actionId ?? null;
  } catch {
    return null;
  }
}

export function clearAuthPendingAction(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function consumeAuthPendingAction(): AuthPendingActionId | null {
  const actionId = readAuthPendingAction();

  clearAuthPendingAction();

  return actionId;
}

export function registerAuthPendingActionHandler(
  actionId: AuthPendingActionId,
  handler: AuthPendingActionHandler,
): () => void {
  handlers.set(actionId, handler);

  return () => {
    handlers.delete(actionId);
  };
}

function didHandlerSucceed(result: boolean | void): boolean {
  return result !== false;
}

export async function runAuthPendingAction(actionId: AuthPendingActionId): Promise<boolean> {
  const handler = handlers.get(actionId);

  if (!handler) {
    return false;
  }

  try {
    return didHandlerSucceed(await handler());
  } catch {
    return false;
  }
}

async function consumeAndRunAuthPendingActionImpl(): Promise<boolean> {
  const actionId = consumeAuthPendingAction();

  if (!actionId) {
    return false;
  }

  const ran = await runAuthPendingAction(actionId);

  if (!ran) {
    writeAuthPendingAction(actionId);
  }

  return ran;
}

export async function consumeAndRunAuthPendingAction(): Promise<boolean> {
  if (consumeInFlight) {
    return consumeInFlight;
  }

  consumeInFlight = consumeAndRunAuthPendingActionImpl().finally(() => {
    consumeInFlight = null;
  });

  return consumeInFlight;
}
