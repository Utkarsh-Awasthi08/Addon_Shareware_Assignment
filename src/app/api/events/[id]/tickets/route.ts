import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  EVENT_DETAIL_SELECT,
  getEventWithOwnershipCheck,
  resolveEventTicketSettings,
} from "@/lib/events";
import {
  ticketsConfigPayloadSchema,
  validateRegistrationWindowAgainstEvent,
} from "@/lib/validations/tickets";

class TicketBusinessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TicketBusinessError";
  }
}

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

    if (result.status === "forbidden" || !result.event) {
      return NextResponse.json(
        { error: "You do not have permission to access this event." },
        { status: 403 }
      );
    }

    return NextResponse.json(resolveEventTicketSettings(result.event));
  } catch (error) {
    console.error("Ticket settings fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load ticket and capacity settings." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const result = await getEventWithOwnershipCheck(id, org.id);

    if (result.status === "not_found") {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (result.status === "forbidden" || !result.event) {
      return NextResponse.json(
        { error: "You do not have permission to modify this event." },
        { status: 403 }
      );
    }

    const parsed = ticketsConfigPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the invalid ticket or capacity settings.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const updatedEvent = await prisma.$transaction(async (tx) => {
      const existing = await tx.event.findUniqueOrThrow({
        where: { id: result.event.id },
        select: {
          id: true,
          startTime: true,
          _count: { select: { registrations: true } },
          ticketCategories: {
            select: {
              id: true,
              name: true,
              _count: { select: { registrations: true } },
            },
          },
        },
      });

      const windowError = validateRegistrationWindowAgainstEvent(
        input.registrationStartDate,
        input.registrationEndDate,
        existing.startTime
      );
      if (windowError) {
        throw new TicketBusinessError(windowError.message);
      }

      if (
        input.maxRegistrations !== null &&
        input.maxRegistrations < existing._count.registrations
      ) {
        throw new TicketBusinessError(
          `Maximum registration limit (${input.maxRegistrations}) cannot be less than existing registrations (${existing._count.registrations}).`
        );
      }

      const existingMap = new Map(
        existing.ticketCategories.map((cat) => [cat.id, cat])
      );

      const keptIds = new Set<string>();

      for (const submitted of input.ticketCategories) {
        if (submitted.id && existingMap.has(submitted.id)) {
          keptIds.add(submitted.id);
          const current = existingMap.get(submitted.id)!;
          if (submitted.quantity < current._count.registrations) {
            throw new TicketBusinessError(
              `Cannot reduce "${submitted.name}" quantity below its ${current._count.registrations} existing registration(s).`
            );
          }
        }
      }

      const removedIds: string[] = [];
      for (const current of existing.ticketCategories) {
        if (!keptIds.has(current.id)) {
          if (current._count.registrations > 0) {
            throw new TicketBusinessError(
              `Cannot delete "${current.name}" because it already has ${current._count.registrations} registration(s).`
            );
          }
          removedIds.push(current.id);
        }
      }

      await tx.event.update({
        where: { id: existing.id },
        data: {
          maxRegistrations: input.maxRegistrations,
          registrationStartDate: input.registrationStartDate,
          registrationEndDate: input.registrationEndDate,
        },
        select: { id: true },
      });

      if (removedIds.length > 0) {
        await tx.ticketCategory.deleteMany({
          where: {
            eventId: existing.id,
            id: { in: removedIds },
          },
        });
      }

      for (const submitted of input.ticketCategories) {
        if (submitted.id && existingMap.has(submitted.id)) {
          await tx.ticketCategory.update({
            where: { id: submitted.id },
            data: {
              name: submitted.name,
              description: submitted.description ?? null,
              quantity: submitted.quantity,
              order: submitted.order,
            },
          });
        } else {
          await tx.ticketCategory.create({
            data: {
              eventId: existing.id,
              name: submitted.name,
              description: submitted.description ?? null,
              quantity: submitted.quantity,
              order: submitted.order,
            },
          });
        }
      }

      return tx.event.findUniqueOrThrow({
        where: { id: existing.id },
        select: EVENT_DETAIL_SELECT,
      });
    });

    return NextResponse.json(resolveEventTicketSettings(updatedEvent));
  } catch (error) {
    if (error instanceof TicketBusinessError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Ticket settings update error:", error);
    return NextResponse.json(
      { error: "Unable to save ticket and capacity settings." },
      { status: 500 }
    );
  }
}
