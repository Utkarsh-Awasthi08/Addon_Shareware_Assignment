import { NextResponse, type NextRequest } from "next/server";
import { clearAdminSessionCookie } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ message: "Admin logged out." });
  clearAdminSessionCookie(response, request);
  return response;
}
