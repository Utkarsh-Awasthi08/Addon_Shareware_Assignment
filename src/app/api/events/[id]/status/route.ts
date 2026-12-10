import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  EVENT_DETAIL_SELECT,
  getEventWithOwnershipCheck,
} from "@/lib/events";
import { updateEventStatusSchema } from "@/lib/validations/event";

export async function PATCH(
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

    const parsed = updateEventStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid event status or slug.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { status, slug } = parsed.data;
    if (result.event.isTakenDown && status === "PUBLISHED") {
      return NextResponse.json(
        {
          error:
            "This event has been taken down by the platform administrator and cannot be published.",
        },
        { status: 403 }
      );
    }

    const nextSlug = slug && slug !== result.event.slug ? slug : undefined;

    if (nextSlug) {
      const conflict = await prisma.event.findFirst({
        where: {
          slug: nextSlug,
          id: { not: result.event.id },
        },
        select: { id: true },
      });

      if (conflict) {
        return NextResponse.json(
          {
            error: "This public URL slug is already in use by another event.",
            fieldErrors: {
              slug: ["This public URL slug is already in use."],
            },
          },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.event.update({
      where: { id: result.event.id },
      data: {
        status,
        ...(nextSlug ? { slug: nextSlug } : {}),
      },
      select: EVENT_DETAIL_SELECT,
    });

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/events/${updated.id}`);
    revalidatePath(`/event/${result.event.slug}`);
    if (updated.slug !== result.event.slug) {
      revalidatePath(`/event/${updated.slug}`);
    }

    return NextResponse.json({ event: updated });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "This public URL slug is already in use by another event.",
          fieldErrors: {
            slug: ["This public URL slug is already in use."],
          },
        },
        { status: 409 }
      );
    }

    console.error("Event status update error:", error);
    return NextResponse.json(
      { error: "Unable to update event publishing status." },
      { status: 500 }
    );
  }
}
