import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";

const updateOrgStatusSchema = z.object({
  isActive: z.boolean({
    error: "isActive must be a boolean",
  }),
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
    return NextResponse.json(
      { error: "Organization not found." },
      { status: 404 }
    );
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

  const parsed = updateOrgStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid status payload.",
      },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.organization.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Organization not found." },
        { status: 404 }
      );
    }

    const updated = await prisma.organization.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/dashboard");

    return NextResponse.json({ organization: updated });
  } catch (error) {
    console.error("Admin update organization status error:", error);
    return NextResponse.json(
      { error: "Unable to update organization status." },
      { status: 500 }
    );
  }
}
