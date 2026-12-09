import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  verifySessionToken,
} from "@/lib/jwt";

export const PUBLIC_ORG_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  logoUrl: true,
  description: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.OrganizationSelect;

export type PublicOrganization = Prisma.OrganizationGetPayload<{
  select: typeof PUBLIC_ORG_SELECT;
}>;

function shouldUseSecureCookie(request?: NextRequest): boolean {
  if (request) {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    if (forwardedProto) {
      return forwardedProto === "https";
    }
    return request.nextUrl.protocol === "https:";
  }

  return (
    process.env.NODE_ENV === "production" &&
    (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false)
  );
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  request?: NextRequest
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request?: NextRequest
): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: 0,
  });
}

/**
 * Data Access Layer helper that verifies the HTTP-only JWT cookie and fetches
 * the authenticated Organization from PostgreSQL (without passwordHash).
 * Memoized per React render pass via React.cache.
 */
export const getAuthenticatedOrg = cache(
  async (): Promise<PublicOrganization | null> => {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return null;
    }

    const session = await verifySessionToken(token);
    if (!session) {
      return null;
    }

    const org = await prisma.organization.findUnique({
      where: { id: session.sub },
      select: PUBLIC_ORG_SELECT,
    });

    return org ?? null;
  }
);

/**
 * Server Component / Server Action guard that redirects unauthenticated requests to /login.
 */
export async function requireAuthenticatedOrg(): Promise<PublicOrganization> {
  const org = await getAuthenticatedOrg();
  if (!org) {
    redirect("/login");
  }
  return org;
}

/**
 * API Route guard enforcing server-side authentication and multi-tenant isolation.
 */
export async function requireApiOrg(): Promise<
  | { org: PublicOrganization; errorResponse: null }
  | { org: null; errorResponse: NextResponse }
> {
  const org = await getAuthenticatedOrg();
  if (!org) {
    return {
      org: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      ),
    };
  }
  return { org, errorResponse: null };
}
