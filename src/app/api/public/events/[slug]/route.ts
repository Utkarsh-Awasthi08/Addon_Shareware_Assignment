import { NextResponse } from "next/server";
import {
  getPublicEventBySlug,
  resolveEventFormFields,
  resolveEventLandingPageConfig,
  resolveEventTicketSettings,
  serializeEventForLandingPage,
} from "@/lib/events";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 100) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  try {
    const event = await getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (event.isTakenDown) {
      return NextResponse.json(
        {
          error: "This event has been removed by the platform administrator.",
          isTakenDown: true,
          takedownReason: event.takedownReason,
        },
        { status: 403 }
      );
    }

    const eventContext = serializeEventForLandingPage(event);
    const { config: landingPageConfig } = resolveEventLandingPageConfig(event);
    const { fields: formFields } = resolveEventFormFields(event);
    const { availability } = resolveEventTicketSettings(event);

    return NextResponse.json({
      event: eventContext,
      organization: event.organization,
      landingPageConfig,
      formFields,
      availability,
    });
  } catch (error) {
    console.error("Public event fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load event details." },
      { status: 500 }
    );
  }
}
