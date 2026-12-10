import { NextResponse, type NextRequest } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { buildParticipantsCsv } from "@/lib/csv";
import {
  getEventStatsAndParticipants,
  parseParticipantFilters,
} from "@/lib/event-management";
import {
  getEventWithOwnershipCheck,
  resolveEventFormFields,
} from "@/lib/events";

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
        { error: "You do not have permission to export participants for this event." },
        { status: 403 }
      );
    }

    const filters = parseParticipantFilters(request.nextUrl.searchParams);
    const { participants } = await getEventStatsAndParticipants(
      result.event,
      filters
    );
    const { fields } = resolveEventFormFields(result.event);
    const csvContent = buildParticipantsCsv(participants, fields);

    const safeSlug = result.event.slug.replace(/[^a-z0-9-_]/gi, "-") || "event";
    const filename = `${safeSlug}-participants.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Participant CSV export error:", error);
    return NextResponse.json(
      { error: "Unable to export participants CSV." },
      { status: 500 }
    );
  }
}
