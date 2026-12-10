import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "org_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const ADMIN_SESSION_COOKIE_NAME = "admin_session";
export const ADMIN_SESSION_DURATION_SECONDS = 60 * 60 * 24; // 24 hours

export interface SessionPayload {
  sub: string;
  email: string;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET environment variable must be set and at least 16 characters long."
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a stateless HS256 JWT representing an authenticated organization session.
 */
export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ email: payload.email, role: "org" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getJwtSecret());
}

/**
 * Verifies an organization JWT session token (rejecting admin-scoped tokens).
 */
export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
      return null;
    }

    if (payload.role !== undefined && payload.role !== "org") {
      return null;
    }

    return {
      sub: payload.sub,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

/**
 * Signs a stateless HS256 JWT strictly scoped to platform admin sessions.
 */
export async function signAdminSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ email: payload.email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_DURATION_SECONDS}s`)
    .sign(getJwtSecret());
}

/**
 * Verifies an admin JWT session token (strictly requires role === "admin").
 */
export async function verifyAdminSessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      payload.role !== "admin"
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      email: payload.email,
    };
  } catch {
    return null;
  }
}
