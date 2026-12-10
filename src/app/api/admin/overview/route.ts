import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/admin-auth";
import { getAdminOverviewStats } from "@/lib/admin-dashboard";

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const overview = await getAdminOverviewStats();
    return NextResponse.json({ overview });
  } catch (error) {
    console.error("Admin overview fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load platform overview metrics." },
      { status: 500 }
    );
  }
}
