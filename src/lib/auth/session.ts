import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";

// See planning/03-tech-stack.md#5-security-implementation-notes

export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

function isSecureOrigin(appUrl: string) {
  return appUrl.startsWith("https://");
}

export function sessionCookieName(appUrl: string = getEnv().APP_URL) {
  return isSecureOrigin(appUrl) ? "__Host-session" : "session";
}

export function sessionVersion(
  secret: string,
  username: string,
  passwordHash: string,
) {
  return createHmac("sha256", secret)
    .update(username + passwordHash, "utf8")
    .digest()
    .subarray(0, 16)
    .toString("hex");
}

export async function signSession() {
  const env = getEnv();
  return new SignJWT({
    ver: sessionVersion(
      env.SESSION_SECRET,
      env.OWNER_USERNAME,
      env.OWNER_PASSWORD_HASH,
    ),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(new TextEncoder().encode(env.SESSION_SECRET));
}

export async function verifySession(token: string | undefined) {
  if (!token) return false;
  try {
    const env = getEnv();
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(env.SESSION_SECRET),
      { algorithms: ["HS256"], subject: "owner" },
    );
    return (
      payload.ver ===
      sessionVersion(
        env.SESSION_SECRET,
        env.OWNER_USERNAME,
        env.OWNER_PASSWORD_HASH,
      )
    );
  } catch {
    return false;
  }
}

export async function hasOwnerSession() {
  const store = await cookies();
  return verifySession(store.get(sessionCookieName())?.value);
}

export async function startSession() {
  const store = await cookies();
  store.set(sessionCookieName(), await signSession(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  const store = await cookies();
  store.set(sessionCookieName(), "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
