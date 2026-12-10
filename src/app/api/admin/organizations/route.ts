import { NextResponse, type NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/admin-auth";
import { getAdminOrganizations } from "@/lib/admin-dashboard";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const search = request.nextUrl.searchParams.get("search") ?? undefined;
    const organizations = await getAdminOrganizations(search);
    return NextResponse.json({ organizations });
  } catch (error) {
    console.error("Admin organizations list error:", error);
    return NextResponse.json(
      { error: "Unable to load organizations." },
      { status: 500 }
    );
  }
}
