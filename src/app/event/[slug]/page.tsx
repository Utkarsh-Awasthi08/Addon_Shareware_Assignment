import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PublicEventPageClient } from "@/components/events/PublicEventPageClient";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getPublicEventBySlug,
  resolveEventFormFields,
  resolveEventLandingPageConfig,
  resolveEventTicketSettings,
  serializeEventForLandingPage,
} from "@/lib/events";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  if (typeof slug !== "string" || !slug.trim()) {
    return {
      title: "Event",
      description: "Event details and registration.",
    };
  }

  const event = await getPublicEventBySlug(slug);

  if (!event) {
    return {
      title: "Event Not Found",
      description: "This event is not currently published or could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const { config } = resolveEventLandingPageConfig(event);
  const title = config.hero.heading || event.name;
  const description = event.description.slice(0, 160);
  const banner = config.hero.bannerUrl || event.bannerUrl;

  return {
    title: `${title} — ${event.organization.name}`,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      ...(banner ? { images: [{ url: banner }] } : {}),
    },
  };
}

async function PublicEventView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const eventContext = serializeEventForLandingPage(event);
  const { config: landingPageConfig } = resolveEventLandingPageConfig(event);
  const { fields: formFields } = resolveEventFormFields(event);
  const { availability } = resolveEventTicketSettings(event);

  return (
    <PublicEventPageClient
      event={eventContext}
      landingPageConfig={landingPageConfig}
      formFields={formFields}
      availability={availability}
    />
  );
}

export default function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Skeleton className="h-80 w-full rounded-none" />
          <div className="mx-auto max-w-5xl space-y-6 px-5 py-12">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      }
    >
      <PublicEventView params={params} />
    </Suspense>
  );
}
