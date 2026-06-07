import { jwtVerify, SignJWT } from "jose";

import { accessSecret, refreshSecret } from "./secrets";

export interface AccessClaims {
  sub: string;
  email: string;
}

export interface RefreshClaims extends AccessClaims {
  jti: string;
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ email: claims.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(accessSecret());
}

export async function signRefreshToken(claims: RefreshClaims): Promise<string> {
  return new SignJWT({ email: claims.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setJti(claims.jti)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(refreshSecret());
}

export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  const { payload } = await jwtVerify(token, accessSecret());

  return { sub: String(payload.sub), email: String(payload.email ?? "") };
}

export async function verifyRefreshToken(
  token: string,
): Promise<RefreshClaims> {
  const { payload } = await jwtVerify(token, refreshSecret());

  return {
    sub: String(payload.sub),
    email: String(payload.email ?? ""),
    jti: typeof payload.jti === "string" ? payload.jti : "",
  };
}
