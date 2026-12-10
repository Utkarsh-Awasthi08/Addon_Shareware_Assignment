import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  getEventWithOwnershipCheck,
  resolveEventLandingPageConfig,
  serializeEventForLandingPage,
} from "@/lib/events";
import { landingPageConfigSchema } from "@/lib/validations/landing-page";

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

    const { config, isDefault } = resolveEventLandingPageConfig(result.event);
    return NextResponse.json({
      event: serializeEventForLandingPage(result.event),
      config,
      isDefault,
    });
  } catch (error) {
    console.error("Landing page fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load landing page configuration." },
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
      { error: "Invalid JSON payload." },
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
        { error: "You do not have permission to edit this event." },
        { status: 403 }
      );
    }

    const parsed = landingPageConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid landing page configuration.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const updatedConfig = parsed.data;

    await prisma.event.update({
      where: { id: result.event.id },
      data: {
        landingPageConfig: updatedConfig as unknown as Prisma.InputJsonValue,
      },
      select: { id: true },
    });

    return NextResponse.json({
      config: updatedConfig,
      isDefault: false,
    });
  } catch (error) {
    console.error("Landing page update error:", error);
    return NextResponse.json(
      { error: "Unable to save landing page configuration." },
      { status: 500 }
    );
  }
}
