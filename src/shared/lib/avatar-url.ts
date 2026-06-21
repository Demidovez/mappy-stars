const GOOGLE_AVATAR_HOST_PATTERN = /(^|\.)googleusercontent\.com$/i;

export function isGoogleAvatarUrl(avatarUrl: null | string | undefined): boolean {
  if (!avatarUrl) {
    return false;
  }

  try {
    const host = new URL(avatarUrl).hostname;

    return GOOGLE_AVATAR_HOST_PATTERN.test(host);
  } catch {
    return false;
  }
}

export function resolveAvatarUrlFromGoogle(
  existingAvatarUrl: null | string | undefined,
  googlePicture: null | string | undefined,
): string | undefined {
  const picture = googlePicture?.trim();

  if (!picture) {
    return undefined;
  }

  if (!existingAvatarUrl) {
    return picture;
  }

  if (isGoogleAvatarUrl(existingAvatarUrl)) {
    return picture;
  }

  return undefined;
}
