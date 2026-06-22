/**
 * In-process per-key async mutex. Serializes async work that shares a logical
 * key so two concurrent callers never run the critical section at the same time.
 *
 * Suited to the single-container deployment: the Freemius webhook and the
 * client-side `/billing/sync` fulfillment both hit the same Node process, so a
 * process-local lock fully serializes them (the DB unique index on
 * payments(provider, providerRef) is the cross-instance backstop).
 */
const chains = new Map<string, Promise<unknown>>();

export async function withKeyedLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = chains.get(key) ?? Promise.resolve();
  // The new tail never rejects, so a failed run does not break the chain.
  const run = previous.then(fn, fn);

  const tail = run.then(
    () => undefined,
    () => undefined,
  );

  chains.set(key, tail);

  void tail.then(() => {
    if (chains.get(key) === tail) {
      chains.delete(key);
    }
  });

  return run;
}
