import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendRegistrationConfirmationEmail } from "@/lib/email";
import {
  getPublicEventBySlug,
  PUBLIC_EVENT_SELECT,
  resolveEventFormFields,
} from "@/lib/events";
import { computeRegistrationAvailability } from "@/lib/registrationAvailability";
import {
  buildStoredFormData,
  extractParticipantSummary,
  generateRegistrationCode,
} from "@/lib/registrationHelpers";
import { validateRegistrationForm } from "@/lib/validateRegistrationForm";

const registerBodySchema = z.object({
  formData: z.record(z.string(), z.unknown()),
  ticketCategoryId: z.string().trim().min(1).max(80).optional(),
});

class RegistrationFlowError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "RegistrationFlowError";
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || slug.length > 100) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsedBody = registerBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Invalid registration submission format." },
      { status: 400 }
    );
  }

  const { formData, ticketCategoryId } = parsedBody.data;

  try {
    const publicEvent = await getPublicEventBySlug(slug);
    if (!publicEvent) {
      return NextResponse.json(
        { error: "Event not found or not currently open for registration." },
        { status: 404 }
      );
    }

    if (publicEvent.isTakenDown) {
      return NextResponse.json(
        { error: "This event has been removed by the platform administrator." },
        { status: 403 }
      );
    }

    if (publicEvent.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Event not found or not currently open for registration." },
        { status: 404 }
      );
    }

    const { fields } = resolveEventFormFields(publicEvent);
    const validation = validateRegistrationForm(fields, formData);

    if (!validation.isValid) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted registration fields.",
          fieldErrors: validation.errors,
        },
        { status: 400 }
      );
    }

    const participant = extractParticipantSummary(
      fields,
      validation.sanitizedData
    );
    const storedFormData = buildStoredFormData(
      fields,
      validation.sanitizedData
    );

    const createdResult = await prisma.$transaction(async (tx) => {
      // Lock the event row to serialize concurrent capacity checks and prevent overbooking.
      await tx.$queryRaw`SELECT id FROM events WHERE id = ${publicEvent.id} FOR UPDATE`;

      const lockedEvent = await tx.event.findUnique({
        where: { id: publicEvent.id },
        select: PUBLIC_EVENT_SELECT,
      });

      if (!lockedEvent) {
        throw new RegistrationFlowError(
          404,
          "Event not found or no longer accepting registrations."
        );
      }

      if (lockedEvent.isTakenDown) {
        throw new RegistrationFlowError(
          403,
          "This event has been removed by the platform administrator."
        );
      }

      if (lockedEvent.status !== "PUBLISHED") {
        throw new RegistrationFlowError(
          404,
          "Event not found or no longer accepting registrations."
        );
      }

      const availability = computeRegistrationAvailability({
        status: lockedEvent.status,
        maxRegistrations: lockedEvent.maxRegistrations,
        registrationStartDate: lockedEvent.registrationStartDate,
        registrationEndDate: lockedEvent.registrationEndDate,
        totalRegistrations: lockedEvent._count.registrations,
        ticketCategories: lockedEvent.ticketCategories.map((cat) => ({
          id: cat.id,
          name: cat.name,
          description: cat.description,
          quantity: cat.quantity,
          order: cat.order,
          registeredCount: cat._count.registrations,
        })),
      });

      if (!availability.isRegistrationOpen) {
        const reasonMessage =
          availability.closedReason === "NOT_STARTED"
            ? "Registrations for this event have not opened yet."
            : availability.closedReason === "ENDED"
              ? "Registrations for this event have closed."
              : "All seats are filled — registrations are closed.";
        throw new RegistrationFlowError(409, reasonMessage);
      }

      let resolvedCategoryId: string | null = null;
      let resolvedCategoryName: string | null = null;

      if (availability.categories.length > 0) {
        if (!ticketCategoryId) {
          throw new RegistrationFlowError(
            400,
            "Please select a ticket category."
          );
        }

        const chosenCategory = availability.categories.find(
          (cat) => cat.id === ticketCategoryId
        );

        if (!chosenCategory) {
          throw new RegistrationFlowError(
            400,
            "Selected ticket category does not belong to this event."
          );
        }

        if (chosenCategory.isSoldOut || chosenCategory.remainingSeats <= 0) {
          throw new RegistrationFlowError(
            409,
            `"${chosenCategory.name}" tickets are sold out.`
          );
        }

        resolvedCategoryId = chosenCategory.id;
        resolvedCategoryName = chosenCategory.name;
      }

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const registrationCode = generateRegistrationCode();
        try {
          const registration = await tx.registration.create({
            data: {
              registrationCode,
              eventId: lockedEvent.id,
              ticketCategoryId: resolvedCategoryId,
              ticketCategoryName: resolvedCategoryName,
              participantName: participant.participantName,
              participantEmail: participant.participantEmail,
              participantPhone: participant.participantPhone,
              formData: storedFormData as unknown as Prisma.InputJsonValue,
            },
            select: {
              id: true,
              registrationCode: true,
              ticketCategoryId: true,
              ticketCategoryName: true,
              participantName: true,
              participantEmail: true,
              participantPhone: true,
              createdAt: true,
            },
          });

          return {
            registration,
            event: lockedEvent,
          };
        } catch (err) {
          if (
            err instanceof Prisma.PrismaClientKnownRequestError &&
            err.code === "P2002" &&
            attempt < 4
          ) {
            continue;
          }
          throw err;
        }
      }

      throw new Error("Failed to generate unique registration code");
    });

    let emailSent = false;
    if (createdResult.registration.participantEmail) {
      const emailResult = await sendRegistrationConfirmationEmail({
        to: createdResult.registration.participantEmail,
        participantName: createdResult.registration.participantName,
        registrationCode: createdResult.registration.registrationCode,
        eventName: createdResult.event.name,
        eventSlug: createdResult.event.slug,
        eventStartTime: createdResult.event.startTime,
        eventEndTime: createdResult.event.endTime,
        isOnline: createdResult.event.isOnline,
        venue: createdResult.event.venue,
        organizerName: createdResult.event.organizerName,
        ticketCategoryName: createdResult.registration.ticketCategoryName,
      });
      emailSent = emailResult.sent;
    }

    return NextResponse.json(
      {
        registration: {
          ...createdResult.registration,
          createdAt: createdResult.registration.createdAt.toISOString(),
        },
        event: {
          id: createdResult.event.id,
          name: createdResult.event.name,
          slug: createdResult.event.slug,
        },
        emailSent,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof RegistrationFlowError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("Participant registration error:", error);
    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 }
    );
  }
}
