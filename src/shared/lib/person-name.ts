export const PERSON_NAME_PART_MAX_LENGTH = 64;

/** Freemius does not document a charset; keep names checkout-safe (no +, spaces, etc.). */
export const PERSON_NAME_PART_PATTERN = /^[\p{L}\d-]+$/u;

export type PersonNamePartIssue = "empty" | "invalid_characters" | "too_long";

export function getPersonNamePartIssue(value: string): null | PersonNamePartIssue {
  const trimmed = value.trim();

  if (!trimmed) {
    return "empty";
  }

  if (trimmed.length > PERSON_NAME_PART_MAX_LENGTH) {
    return "too_long";
  }

  if (!PERSON_NAME_PART_PATTERN.test(trimmed) || !/[\p{L}\d]/u.test(trimmed)) {
    return "invalid_characters";
  }

  return null;
}

export function isValidPersonNamePart(value: string): boolean {
  return getPersonNamePartIssue(value) === null;
}
