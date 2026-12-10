import { NextResponse, type NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/admin-auth";
import { getAdminEvents } from "@/lib/admin-dashboard";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const search = request.nextUrl.searchParams.get("search") ?? undefined;
    const events = await getAdminEvents(search);
    return NextResponse.json({ events });
  } catch (error) {
    console.error("Admin events list error:", error);
    return NextResponse.json(
      { error: "Unable to load events." },
      { status: 500 }
    );
  }
}
