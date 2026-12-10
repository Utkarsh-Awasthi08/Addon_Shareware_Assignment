import { NextResponse, type NextRequest } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import {
  getEventStatsAndParticipants,
  parseParticipantFilters,
} from "@/lib/event-management";
import { getEventWithOwnershipCheck } from "@/lib/events";

export async function GET(
  request: NextRequest,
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

    if (result.status === "forbidden" || !result.event) {
      return NextResponse.json(
        { error: "You do not have permission to view participants for this event." },
        { status: 403 }
      );
    }

    const filters = parseParticipantFilters(request.nextUrl.searchParams);
    const data = await getEventStatsAndParticipants(result.event, filters);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Event participants fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load event stats and participants." },
      { status: 500 }
    );
  }
}
