import { EMAIL_PATTERN } from "@/shared/lib";
import { getPersonNamePartIssue } from "@/shared/lib/person-name";

const PERSON_NAME_PART_ERROR_KEYS = {
  empty: "authNameRequired",
  invalid_characters: "authNameInvalidCharacters",
  too_long: "authNameTooLong",
} as const;

/** Returns the translation key for the first validation failure, or null when valid. */
export function validateOtpEmail(email: string): null | string {
  if (!email) {
    return "authEmailRequired";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "authEmailInvalid";
  }

  return null;
}

export function validateOtpCode(otp: string): null | string {
  if (!otp) {
    return "authOtpRequired";
  }

  if (!/^\d{6}$/.test(otp)) {
    return "authOtpInvalidFormat";
  }

  return null;
}

export function validatePersonNamePart(value: string): null | string {
  const issue = getPersonNamePartIssue(value);

  return issue ? PERSON_NAME_PART_ERROR_KEYS[issue] : null;
}
