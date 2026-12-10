import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/admin-auth";

export async function GET() {
  const { admin, errorResponse } = await requireApiAdmin();
  if (errorResponse) {
    return errorResponse;
  }

  return NextResponse.json({ admin });
}
