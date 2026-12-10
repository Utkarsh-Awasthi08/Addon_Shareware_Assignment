import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  getEventWithOwnershipCheck,
  resolveEventFormFields,
} from "@/lib/events";
import { formConfigPayloadSchema } from "@/lib/validations/form";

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

    const { fields, isDefault } = resolveEventFormFields(result.event);
    return NextResponse.json({ fields, isDefault });
  } catch (error) {
    console.error("Form config fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load registration form configuration." },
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

    const parsed = formConfigPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the invalid form field settings.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    await prisma.event.update({
      where: { id: result.event.id },
      data: {
        formFields: parsed.data.fields as unknown as Prisma.InputJsonValue,
      },
      select: { id: true },
    });

    return NextResponse.json({
      fields: parsed.data.fields,
      isDefault: false,
    });
  } catch (error) {
    console.error("Form config update error:", error);
    return NextResponse.json(
      { error: "Unable to save registration form configuration." },
      { status: 500 }
    );
  }
}
