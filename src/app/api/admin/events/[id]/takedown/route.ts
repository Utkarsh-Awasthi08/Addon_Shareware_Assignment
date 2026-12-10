import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";

const takedownSchema = z.object({
  isTakenDown: z.boolean({
    error: "isTakenDown must be a boolean",
  }),
  takedownReason: z
    .string()
    .trim()
    .max(500, "Takedown reason must be 500 characters or fewer")
    .nullable()
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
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

  const parsed = takedownSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid takedown payload.",
      },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.event.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const nextTakenDown = parsed.data.isTakenDown;
    const nextReason = nextTakenDown
      ? parsed.data.takedownReason?.trim() || null
      : null;

    const updated = await prisma.event.update({
      where: { id },
      data: {
        isTakenDown: nextTakenDown,
        takedownReason: nextReason,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        isTakenDown: true,
        takedownReason: true,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/events/${updated.id}`);
    revalidatePath(`/event/${updated.slug}`);

    return NextResponse.json({ event: updated });
  } catch (error) {
    console.error("Admin event takedown error:", error);
    return NextResponse.json(
      { error: "Unable to update event takedown status." },
      { status: 500 }
    );
  }
}
