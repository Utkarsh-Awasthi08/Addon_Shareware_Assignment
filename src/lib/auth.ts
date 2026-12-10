import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/jwt";
import {
  clearSessionCookie,
  setSessionCookie,
  shouldUseSecureCookie,
} from "@/lib/session-cookies";

export { clearSessionCookie, setSessionCookie, shouldUseSecureCookie };

export const PUBLIC_ORG_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  logoUrl: true,
  description: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.OrganizationSelect;

export type PublicOrganization = Prisma.OrganizationGetPayload<{
  select: typeof PUBLIC_ORG_SELECT;
}>;

export type OrgSessionLookup =
  | { state: "unauthenticated"; org: null }
  | { state: "missing"; org: null }
  | { state: "deactivated"; org: null }
  | { state: "active"; org: PublicOrganization };

export const getAuthenticatedOrgStatus = cache(
  async (): Promise<OrgSessionLookup> => {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return { state: "unauthenticated", org: null };
    }

    const session = await verifySessionToken(token);
    if (!session) {
      return { state: "unauthenticated", org: null };
    }

    const org = await prisma.organization.findUnique({
      where: { id: session.sub },
      select: PUBLIC_ORG_SELECT,
    });

    if (!org) {
      return { state: "missing", org: null };
    }

    if (!org.isActive) {
      return { state: "deactivated", org: null };
    }

    return { state: "active", org };
  }
);

/**
 * Data Access Layer helper that verifies the HTTP-only JWT cookie and fetches
 * the active authenticated Organization from PostgreSQL (without passwordHash).
 */
export const getAuthenticatedOrg = cache(
  async (): Promise<PublicOrganization | null> => {
    const result = await getAuthenticatedOrgStatus();
    return result.state === "active" ? result.org : null;
  }
);

/**
 * Server Component / Server Action guard redirecting unauthenticated or deactivated requests to /login.
 */
export async function requireAuthenticatedOrg(): Promise<PublicOrganization> {
  const result = await getAuthenticatedOrgStatus();
  if (result.state === "deactivated") {
    redirect("/login?reason=deactivated");
  }
  if (result.state === "missing") {
    redirect("/login?reason=session_expired");
  }
  if (result.state !== "active" || !result.org) {
    redirect("/login");
  }
  return result.org;
}

/**
 * API Route guard enforcing server-side authentication, active status, and multi-tenant isolation.
 */
export async function requireApiOrg(): Promise<
  | { org: PublicOrganization; errorResponse: null }
  | { org: null; errorResponse: NextResponse }
> {
  const result = await getAuthenticatedOrgStatus();
  if (result.state === "deactivated") {
    return {
      org: null,
      errorResponse: NextResponse.json(
        {
          error:
            "Your organization account has been deactivated by the platform admin.",
        },
        { status: 403 }
      ),
    };
  }
  if (result.state !== "active" || !result.org) {
    return {
      org: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      ),
    };
  }
  return { org: result.org, errorResponse: null };
}
