import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { getEventWithOwnershipCheck } from "@/lib/events";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { org, errorResponse } = await requireApiOrg();
  if (errorResponse) {
    return errorResponse;
  }

  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  try {
    const result = await getEventWithOwnershipCheck(id, org.id);

    if (result.status === "not_found") {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (result.status === "forbidden") {
      return NextResponse.json(
        { error: "You do not have permission to access this event." },
        { status: 403 }
      );
    }

    return NextResponse.json({ event: result.event });
  } catch (error) {
    console.error("Event fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load event details. Please try again." },
      { status: 500 }
    );
  }
}
