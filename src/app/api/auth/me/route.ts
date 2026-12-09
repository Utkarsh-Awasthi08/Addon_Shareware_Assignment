import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";

export async function GET() {
  const { org, errorResponse } = await requireApiOrg();
  if (errorResponse) {
    return errorResponse;
  }

  return NextResponse.json({ organization: org });
}
