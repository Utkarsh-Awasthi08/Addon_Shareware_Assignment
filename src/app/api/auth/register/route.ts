import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_ORG_SELECT, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { signSessionToken } from "@/lib/jwt";
import { storageProvider, StorageValidationError } from "@/lib/storage";
import { registerSchema } from "@/lib/validations/auth";

async function parseRegisterRequest(request: NextRequest): Promise<{
  fields: Record<string, unknown>;
  logoFile: File | null;
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const logoEntry = formData.get("logo");
    const logoFile =
      logoEntry instanceof File && logoEntry.size > 0 ? logoEntry : null;

    return {
      fields: {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        password: formData.get("password"),
        description: formData.get("description") ?? undefined,
      },
      logoFile,
    };
  }

  const body = (await request.json()) as Record<string, unknown>;
  return { fields: body, logoFile: null };
}

export async function POST(request: NextRequest) {
  let payload: { fields: Record<string, unknown>; logoFile: File | null };
  try {
    payload = await parseRegisterRequest(request);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = registerSchema.safeParse(payload.fields);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted registration errors.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { name, email, phone, password, description } = parsed.data;

  const existing = await prisma.organization.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json(
      {
        error: "An organization with this email already exists.",
        fieldErrors: {
          email: ["An organization with this email already exists."],
        },
      },
      { status: 409 }
    );
  }

  let logoUrl: string | null = null;
  if (payload.logoFile) {
    try {
      logoUrl = await storageProvider.saveFile(payload.logoFile, "logos");
    } catch (error) {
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

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const organization = await prisma.organization.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        logoUrl,
        description: description ?? null,
      },
      select: PUBLIC_ORG_SELECT,
    });

    const token = await signSessionToken({
      sub: organization.id,
      email: organization.email,
    });

    const response = NextResponse.json({ organization }, { status: 201 });
    setSessionCookie(response, token, request);
    return response;
  } catch (error) {
    if (logoUrl) {
      await storageProvider.deleteFile(logoUrl);
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "An organization with this email already exists.",
          fieldErrors: {
            email: ["An organization with this email already exists."],
          },
        },
        { status: 409 }
      );
    }

    console.error("Organization registration error:", error);
    return NextResponse.json(
      { error: "Unable to create organization. Please try again." },
      { status: 500 }
    );
  }
}
