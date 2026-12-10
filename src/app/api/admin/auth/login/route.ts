import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { setAdminSessionCookie } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { signAdminSessionToken } from "@/lib/jwt";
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
        error: "Please enter a valid admin email and password.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  try {
    const admin = await prisma.admin.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!admin) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordMatches) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    const token = await signAdminSessionToken({
      sub: admin.id,
      email: admin.email,
    });

    const { passwordHash: _omitted, ...publicAdmin } = admin;
    void _omitted;

    const response = NextResponse.json({ admin: publicAdmin });
    setAdminSessionCookie(response, token, request);
    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
