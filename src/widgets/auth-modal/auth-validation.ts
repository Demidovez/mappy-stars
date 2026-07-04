import { EMAIL_PATTERN } from "@/shared/lib";
import { getPersonNamePartIssue } from "@/shared/lib/person-name";

const PERSON_NAME_PART_ERRORS = {
  empty: "Enter your first and last name",
  invalid_characters: "Use only letters, numbers, and hyphens in your name",
  too_long: "Name is too long",
} as const;

/** Returns the error message for the first validation failure, or null when valid. */
export function validateOtpEmail(email: string): null | string {
  if (!email) {
    return "Enter your email address";
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "Enter a valid email address";
  }

  return null;
}

export function validateOtpCode(otp: string): null | string {
  if (!otp) {
    return "Enter the code from your email";
  }

  if (!/^\d{6}$/.test(otp)) {
    return "Enter the 6-digit code from your email";
  }

  return null;
}

export function validatePersonNamePart(value: string): null | string {
  const issue = getPersonNamePartIssue(value);

  return issue ? PERSON_NAME_PART_ERRORS[issue] : null;
}
