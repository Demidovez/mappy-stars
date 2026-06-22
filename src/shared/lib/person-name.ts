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

function sanitizeEmailNameSegment(segment: string): string {
  return segment.replace(/[^\p{L}\d-]/gu, "").replace(/^-+|-+$/g, "");
}

function titleCasePersonNamePart(value: string): string {
  return value
    .split("-")
    .filter((part) => part.length > 0)
    .map((part) => {
      const lower = part.toLowerCase();

      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join("-");
}

function extractEmailLocalPart(email: string): string {
  const atIndex = email.indexOf("@");
  const local = atIndex === -1 ? email : email.slice(0, atIndex);
  const plusIndex = local.indexOf("+");

  return plusIndex === -1 ? local : local.slice(0, plusIndex);
}

function extractEmailDomainLabel(email: string): string {
  const atIndex = email.indexOf("@");

  if (atIndex === -1) {
    return "";
  }

  const domain = email.slice(atIndex + 1);
  const dotIndex = domain.indexOf(".");

  return dotIndex === -1 ? domain : domain.slice(0, dotIndex);
}

export function personNamePartFromEmailSegment(segment: string): string {
  const sanitized = sanitizeEmailNameSegment(segment);

  if (!sanitized || !/[\p{L}\d]/u.test(sanitized)) {
    return "";
  }

  const titled = titleCasePersonNamePart(sanitized);

  if (titled.length > PERSON_NAME_PART_MAX_LENGTH) {
    return titled.slice(0, PERSON_NAME_PART_MAX_LENGTH);
  }

  return titled;
}

export function derivePersonNameFromEmail(email: string): null | { firstName: string; lastName: string } {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    return null;
  }

  const firstName = personNamePartFromEmailSegment(extractEmailLocalPart(normalizedEmail));
  const lastName = personNamePartFromEmailSegment(extractEmailDomainLabel(normalizedEmail));

  if (!firstName && !lastName) {
    return null;
  }

  return {
    firstName: firstName || lastName,
    lastName: lastName || firstName,
  };
}
