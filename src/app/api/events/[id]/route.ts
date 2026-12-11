import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  parseEventRequest,
  processEventMediaUploads,
} from "@/lib/event-request";
import { EVENT_DETAIL_SELECT, getEventWithOwnershipCheck } from "@/lib/events";
import { storageProvider } from "@/lib/storage";
import {
  buildEventDateTimes,
  createEventSchema,
} from "@/lib/validations/event";
import { validateRegistrationWindowAgainstEvent } from "@/lib/validations/tickets";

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

export async function PUT(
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
        { error: "You do not have permission to modify this event." },
        { status: 403 }
      );
    }

    let payload: Awaited<ReturnType<typeof parseEventRequest>>;
    try {
      payload = await parseEventRequest(request);
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const parsed = createEventSchema.safeParse(payload.fields);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted event details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existingEvent = result.event;
    const retainedExistingGallery =
      payload.retainedGalleryUrls ??
      payload.explicitGalleryUrls ??
      existingEvent.galleryUrls ??
      [];

    const mediaResult = await processEventMediaUploads(
      payload.bannerFile,
      payload.logoFile,
      payload.galleryFiles,
      retainedExistingGallery.length
    );
    if (!mediaResult.ok) {
      return mediaResult.errorResponse;
    }

    const nextGalleryUrls = [
      ...retainedExistingGallery,
      ...mediaResult.galleryUrls,
    ];

    let nextBannerUrl = existingEvent.bannerUrl;
    if (mediaResult.bannerUrl) {
      nextBannerUrl = mediaResult.bannerUrl;
    } else if (payload.removeBanner) {
      nextBannerUrl = null;
    } else if (payload.explicitBannerUrl !== undefined) {
      nextBannerUrl = payload.explicitBannerUrl;
    }

    let nextLogoUrl = existingEvent.logoUrl;
    if (mediaResult.logoUrl) {
      nextLogoUrl = mediaResult.logoUrl;
    } else if (payload.removeLogo) {
      nextLogoUrl = null;
    } else if (payload.explicitLogoUrl !== undefined) {
      nextLogoUrl = payload.explicitLogoUrl;
    }

    const data = parsed.data;
    const { date, startTime, endTime } = buildEventDateTimes(
      data.date,
      data.startTime,
      data.endTime,
      data.timezoneOffsetMinutes
    );

    const windowConflict = validateRegistrationWindowAgainstEvent(
      existingEvent.registrationStartDate,
      existingEvent.registrationEndDate,
      startTime
    );
    if (windowConflict) {
      return NextResponse.json(
        {
          error:
            "Event start date/time must remain after the configured ticket registration window. Update ticket registration dates first or choose a later start time.",
          fieldErrors: {
            startTime: [windowConflict.message],
          },
        },
        { status: 400 }
      );
    }

    try {
      const updated = await prisma.event.update({
        where: { id: existingEvent.id },
        data: {
          name: data.name,
          description: data.description,
          category: data.category,
          date,
          startTime,
          endTime,
          isOnline: data.isOnline,
          venue: data.venue,
          organizerName: data.organizerName,
          contactEmail: data.contactEmail,
          contactPhone: data.contactPhone ?? null,
          bannerUrl: nextBannerUrl,
          logoUrl: nextLogoUrl,
          galleryUrls: nextGalleryUrls,
          promoVideoUrl: data.promoVideoUrl ?? null,
        },
        select: EVENT_DETAIL_SELECT,
      });

      if (
        existingEvent.bannerUrl &&
        existingEvent.bannerUrl !== nextBannerUrl
      ) {
        await storageProvider.deleteFile(existingEvent.bannerUrl);
      }
      if (existingEvent.logoUrl && existingEvent.logoUrl !== nextLogoUrl) {
        await storageProvider.deleteFile(existingEvent.logoUrl);
      }

      const removedGalleryUrls = (existingEvent.galleryUrls ?? []).filter(
        (url) => !nextGalleryUrls.includes(url)
      );
      if (removedGalleryUrls.length > 0) {
        await Promise.allSettled(
          removedGalleryUrls.map((url) => storageProvider.deleteFile(url))
        );
      }

      revalidatePath("/dashboard");
      revalidatePath(`/dashboard/events/${updated.id}`);
      revalidatePath(`/event/${updated.slug}`);

      return NextResponse.json({ event: updated });
    } catch (updateError) {
      if (mediaResult.bannerUrl) {
        await storageProvider.deleteFile(mediaResult.bannerUrl);
      }
      if (mediaResult.logoUrl) {
        await storageProvider.deleteFile(mediaResult.logoUrl);
      }
      await Promise.allSettled(
        mediaResult.galleryUrls.map((url) => storageProvider.deleteFile(url))
      );
      throw updateError;
    }
  } catch (error) {
    console.error("Event update error:", error);
    return NextResponse.json(
      { error: "Unable to update event details. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
        { error: "You do not have permission to delete this event." },
        { status: 403 }
      );
    }

    const registrationFilesToDelete: string[] = [];
    const registrations = await prisma.registration.findMany({
      where: { eventId: result.event.id },
      select: { formData: true },
    });
    for (const reg of registrations) {
      if (reg.formData && typeof reg.formData === "object") {
        const record = reg.formData as {
          values?: Record<string, unknown>;
        };
        if (record.values && typeof record.values === "object") {
          for (const val of Object.values(record.values)) {
            if (
              typeof val === "string" &&
              val.startsWith("/api/uploads/registrations/")
            ) {
              registrationFilesToDelete.push(val);
            }
          }
        }
      }
    }

    await prisma.event.delete({
      where: { id: result.event.id },
    });

    await Promise.allSettled([
      result.event.bannerUrl
        ? storageProvider.deleteFile(result.event.bannerUrl)
        : Promise.resolve(),
      result.event.logoUrl
        ? storageProvider.deleteFile(result.event.logoUrl)
        : Promise.resolve(),
      ...(result.event.galleryUrls ?? []).map((url) =>
        storageProvider.deleteFile(url)
      ),
      ...registrationFilesToDelete.map((url) =>
        storageProvider.deleteFile(url)
      ),
    ]);

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/events/${result.event.id}`);
    revalidatePath(`/event/${result.event.slug}`);

    return NextResponse.json({ deleted: true, id: result.event.id });
  } catch (error) {
    console.error("Event deletion error:", error);
    return NextResponse.json(
      { error: "Unable to delete event. Please try again." },
      { status: 500 }
    );
  }
}
