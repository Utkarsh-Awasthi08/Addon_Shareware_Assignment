import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { signSessionToken } from "@/lib/jwt";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please enter a valid email and password.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  try {
    const org = await prisma.organization.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: true,
      },
    });

    if (!org) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordMatches = await bcrypt.compare(password, org.passwordHash);
    if (!passwordMatches) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!org.isActive) {
      return NextResponse.json(
        {
          error:
            "Your organization account has been deactivated by the platform admin.",
        },
        { status: 403 }
      );
    }

    const token = await signSessionToken({
      sub: org.id,
      email: org.email,
    });

    const { passwordHash: _omitted, ...publicOrg } = org;
    void _omitted;

    const response = NextResponse.json({ organization: publicOrg });
    setSessionCookie(response, token, request);
    return response;
  } catch (error) {
    console.error("Organization login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
