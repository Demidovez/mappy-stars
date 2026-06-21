import { Query } from "node-appwrite";

import { getServerAccountWithSession, getServerUsers } from "@/server/appwrite/client";

import { fetchGoogleProfilePicture } from "./google-profile";

interface OAuthSessionRef {
  $id: string;
  secret: string;
}

export async function resolveGoogleAvatarUrlForUser(
  userId: string,
  session?: OAuthSessionRef,
): Promise<string | undefined> {
  const accessToken = await resolveGoogleProviderAccessToken(userId, session);

  if (!accessToken) {
    return undefined;
  }

  const picture = await fetchGoogleProfilePicture(accessToken);

  return picture ?? undefined;
}

async function resolveGoogleProviderAccessToken(userId: string, session?: OAuthSessionRef): Promise<null | string> {
  if (session) {
    const fromSession = await tryGoogleAccessTokenFromSession(session);

    if (fromSession) {
      return fromSession;
    }
  }

  return tryGoogleAccessTokenFromIdentities(userId);
}

async function tryGoogleAccessTokenFromSession(session: OAuthSessionRef): Promise<null | string> {
  try {
    const account = getServerAccountWithSession(session.secret);

    for (const sessionId of [session.$id, "current"] as const) {
      const oauthSession = await account.getSession({ sessionId });
      const token = oauthSession.providerAccessToken.trim();

      if (token && oauthSession.provider === "google") {
        return token;
      }
    }
  } catch {
    /* OAuth session may not expose provider token yet */
  }

  return null;
}

async function tryGoogleAccessTokenFromIdentities(userId: string): Promise<null | string> {
  try {
    const list = await getServerUsers().listIdentities({
      queries: [Query.equal("userId", userId), Query.equal("provider", "google"), Query.limit(1)],
      total: false,
    });

    const identity = list.identities[0];

    if (!identity) {
      return null;
    }

    const token = identity.providerAccessToken.trim();

    return token || null;
  } catch {
    return null;
  }
}
