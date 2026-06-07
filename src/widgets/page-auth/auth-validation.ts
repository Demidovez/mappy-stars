import { EMAIL_PATTERN } from "@/shared/lib";

export function isSafeInternalRedirect(path: string): boolean {
  const isRootRelative = path.startsWith("/");
  const isProtocolRelative = path.startsWith("//");
  const hasProtocol = path.includes("://");
  const hasNewlines = path.includes("\n") || path.includes("\r");

  return isRootRelative && !isProtocolRelative && !hasProtocol && !hasNewlines;
}

/** Returns the translation key for the first validation failure, or null when valid. */
export function validateAuthInput(
  mode: "login" | "register",
  email: string,
  password: string,
  passwordConfirm: string,
): null | string {
  if (!email) {
    return "authEmailRequired";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "authEmailInvalid";
  }

  if (!password) {
    return "authPasswordRequired";
  }

  if (password.length < 8) {
    return "authPasswordTooShort";
  }

  if (mode === "register") {
    if (!passwordConfirm) {
      return "authPasswordConfirmRequired";
    }

    if (password !== passwordConfirm) {
      return "authPasswordMismatch";
    }
  }

  return null;
}
