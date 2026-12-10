import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  ADMIN_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifyAdminSessionToken,
  verifySessionToken,
} from "@/lib/jwt";
import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "@/lib/session-cookies";

export { clearAdminSessionCookie, setAdminSessionCookie };

export const PUBLIC_ADMIN_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AdminSelect;

export type PublicAdmin = Prisma.AdminGetPayload<{
  select: typeof PUBLIC_ADMIN_SELECT;
}>;

/**
 * Verifies the admin_session HTTP-only cookie and fetches the Admin profile (without passwordHash).
 */
export const getAuthenticatedAdmin = cache(
  async (): Promise<PublicAdmin | null> => {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return null;
    }

    const session = await verifyAdminSessionToken(token);
    if (!session) {
      return null;
    }

    const admin = await prisma.admin.findUnique({
      where: { id: session.sub },
      select: PUBLIC_ADMIN_SELECT,
    });

    return admin ?? null;
  }
);

export async function requireAuthenticatedAdmin(): Promise<PublicAdmin> {
  const cookieStore = await cookies();
  const hasCookie = Boolean(cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value);
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect(hasCookie ? "/admin/login?reason=session_expired" : "/admin/login");
  }
  return admin;
}

export async function requireApiAdmin(): Promise<
  | { admin: PublicAdmin; errorResponse: null }
  | { admin: null; errorResponse: NextResponse }
> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    const cookieStore = await cookies();
    const orgToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const orgSession = orgToken ? await verifySessionToken(orgToken) : null;

    if (orgSession) {
      return {
        admin: null,
        errorResponse: NextResponse.json(
          { error: "Forbidden. Platform administrator access required." },
          { status: 403 }
        ),
      };
    }

    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Admin authentication required." },
        { status: 401 }
      ),
    };
  }

  return { admin, errorResponse: null };
}
