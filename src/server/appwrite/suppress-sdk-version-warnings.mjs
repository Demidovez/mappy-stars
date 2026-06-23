const APPWRITE_SDK_VERSION_WARNING =
  "Warning: The current SDK is built for Appwrite 1.9.5. However, the current Appwrite server version is 1.9.0. Please downgrade your SDK to match the Appwrite version: https://appwrite.io/docs/sdks";

let patched = false;

export function isAppwriteSdkVersionWarning(...args) {
  return args.some((arg) => arg === APPWRITE_SDK_VERSION_WARNING);
}

/** Suppresses noisy Appwrite SDK/server version mismatch warnings in CLI logs. */
export function suppressAppwriteSdkVersionWarnings() {
  if (patched) {
    return;
  }

  patched = true;

  const originalWarn = console.warn.bind(console);

  console.warn = (...args) => {
    if (isAppwriteSdkVersionWarning(...args)) {
      return;
    }

    originalWarn(...args);
  };
}
