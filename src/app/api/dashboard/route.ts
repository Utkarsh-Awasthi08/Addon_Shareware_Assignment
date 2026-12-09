import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { getOrganizationDashboardData } from "@/lib/dashboard";

export async function GET() {
  const { org, errorResponse } = await requireApiOrg();
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const dashboard = await getOrganizationDashboardData(org.id);
    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        email: org.email,
        logoUrl: org.logoUrl,
      },
      ...dashboard,
    });
  } catch (error) {
    console.error("Dashboard fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load dashboard data. Please try again." },
      { status: 500 }
    );
  }
}
