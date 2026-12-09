import { NextResponse, type NextRequest } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ message: "Logged out successfully." });
  clearSessionCookie(response, request);
  return response;
}
