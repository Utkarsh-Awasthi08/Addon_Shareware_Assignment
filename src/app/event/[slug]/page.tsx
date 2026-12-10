import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ShieldAlert } from "lucide-react";
import { PublicEventPageClient } from "@/components/events/PublicEventPageClient";
import { buttonVariants } from "@/components/ui/button";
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

  if (event.isTakenDown) {
    return {
      title: "Event Removed",
      description: "This event has been removed by the platform administrator.",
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

  if (event.isTakenDown) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border bg-background p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-7" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            This event has been removed by the platform administrator
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Registrations and public access for this event have been disabled.
          </p>
          {event.takedownReason && (
            <div className="mt-4 rounded-lg border bg-muted/40 p-3 text-left text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Reason: </span>
              {event.takedownReason}
            </div>
          )}
          <div className="mt-6">
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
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
