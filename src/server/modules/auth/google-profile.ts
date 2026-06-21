const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const REQUEST_TIMEOUT_MS = 5_000;

interface GoogleUserInfo {
  picture?: string;
}

export async function fetchGoogleProfilePicture(accessToken: string): Promise<null | string> {
  const token = accessToken.trim();

  if (!token) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(GOOGLE_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as GoogleUserInfo;
    const picture = payload.picture?.trim();

    return picture || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
