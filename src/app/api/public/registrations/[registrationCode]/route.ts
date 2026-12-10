import { NextResponse } from "next/server";
import { getPublicRegistrationByCode } from "@/lib/events";

export async function GET(
  _request: Request,
  context: { params: Promise<{ registrationCode: string }> }
) {
  const { registrationCode } = await context.params;

  if (!registrationCode || registrationCode.length > 64) {
    return NextResponse.json(
      { error: "Registration not found." },
      { status: 404 }
    );
  }

  try {
    const registration = await getPublicRegistrationByCode(registrationCode);
    if (!registration) {
      return NextResponse.json(
        { error: "Registration not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ registration });
  } catch (error) {
    console.error("Registration confirmation fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load registration confirmation." },
      { status: 500 }
    );
  }
}
