import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import {
  MAX_BANNER_SIZE_BYTES,
  MAX_LOGO_SIZE_BYTES,
} from "@/lib/constants/upload";
import { prisma } from "@/lib/db";
import { EVENT_DETAIL_SELECT, getOrganizationEvents } from "@/lib/events";
import { generateUniqueEventSlug } from "@/lib/slug";
import { storageProvider, StorageValidationError } from "@/lib/storage";
import {
  buildEventDateTimes,
  createEventSchema,
} from "@/lib/validations/event";

async function parseCreateEventRequest(request: NextRequest): Promise<{
  fields: Record<string, unknown>;
  bannerFile: File | null;
  logoFile: File | null;
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const bannerEntry = formData.get("banner");
    const logoEntry = formData.get("logo");
    const offsetRaw = formData.get("timezoneOffsetMinutes");

    return {
      fields: {
        name: formData.get("name"),
        category: formData.get("category"),
        description: formData.get("description"),
        date: formData.get("date"),
        startTime: formData.get("startTime"),
        endTime: formData.get("endTime"),
        timezoneOffsetMinutes:
          typeof offsetRaw === "string" && offsetRaw.trim() !== ""
            ? Number(offsetRaw)
            : undefined,
        isOnline: formData.get("isOnline") === "true",
        venue: formData.get("venue"),
        organizerName: formData.get("organizerName"),
        contactEmail: formData.get("contactEmail"),
        contactPhone: formData.get("contactPhone") ?? undefined,
        promoVideoUrl: formData.get("promoVideoUrl") ?? undefined,
      },
      bannerFile:
        bannerEntry instanceof File && bannerEntry.size > 0
          ? bannerEntry
          : null,
      logoFile:
        logoEntry instanceof File && logoEntry.size > 0 ? logoEntry : null,
    };
  }

  const body = (await request.json()) as Record<string, unknown>;
  return {
    fields: body,
    bannerFile: null,
    logoFile: null,
  };
}

export async function GET() {
  const { org, errorResponse } = await requireApiOrg();
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const events = await getOrganizationEvents(org.id);
    return NextResponse.json({ events });
  } catch (error) {
    console.error("Events list error:", error);
    return NextResponse.json(
      { error: "Unable to load events. Please try again." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { org, errorResponse } = await requireApiOrg();
  if (errorResponse) {
    return errorResponse;
  }

  let payload: {
    fields: Record<string, unknown>;
    bannerFile: File | null;
    logoFile: File | null;
  };
  try {
    payload = await parseCreateEventRequest(request);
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

  let bannerUrl: string | null = null;
  let logoUrl: string | null = null;

  if (payload.bannerFile) {
    try {
      bannerUrl = await storageProvider.saveFile(payload.bannerFile, "events", {
        maxSizeBytes: MAX_BANNER_SIZE_BYTES,
      });
    } catch (error) {
      if (error instanceof StorageValidationError) {
        return NextResponse.json(
          {
            error: error.message,
            fieldErrors: { banner: [error.message] },
          },
          { status: 400 }
        );
      }
      throw error;
    }
  }

  if (payload.logoFile) {
    try {
      logoUrl = await storageProvider.saveFile(payload.logoFile, "events", {
        maxSizeBytes: MAX_LOGO_SIZE_BYTES,
      });
    } catch (error) {
      if (bannerUrl) {
        await storageProvider.deleteFile(bannerUrl);
      }
      if (error instanceof StorageValidationError) {
        return NextResponse.json(
          {
            error: error.message,
            fieldErrors: { logo: [error.message] },
          },
          { status: 400 }
        );
      }
      throw error;
    }
  }

  const data = parsed.data;
  const { date, startTime, endTime } = buildEventDateTimes(
    data.date,
    data.startTime,
    data.endTime,
    data.timezoneOffsetMinutes
  );

  try {
    let slug = await generateUniqueEventSlug(data.name);

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const event = await prisma.event.create({
          data: {
            organizationId: org.id,
            name: data.name,
            slug,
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
            bannerUrl,
            logoUrl,
            promoVideoUrl: data.promoVideoUrl ?? null,
            status: "DRAFT",
          },
          select: EVENT_DETAIL_SELECT,
        });

        return NextResponse.json({ event }, { status: 201 });
      } catch (err) {
        if (
          attempt === 0 &&
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002"
        ) {
          slug = `${await generateUniqueEventSlug(data.name)}-${Date.now().toString(36).slice(-4)}`;
          continue;
        }
        throw err;
      }
    }

    throw new Error("Failed to allocate unique event slug");
  } catch (error) {
    if (bannerUrl) await storageProvider.deleteFile(bannerUrl);
    if (logoUrl) await storageProvider.deleteFile(logoUrl);

    console.error("Event creation error:", error);
    return NextResponse.json(
      { error: "Unable to create event. Please try again." },
      { status: 500 }
    );
  }
}
