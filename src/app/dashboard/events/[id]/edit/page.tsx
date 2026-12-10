import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventForm } from "@/components/events/create-event-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";
import { getEventWithOwnershipCheck } from "@/lib/events";

export const metadata: Metadata = {
  title: "Edit Event Details",
  description:
    "Update event title, description, schedule, location, contact info, and media assets.",
};

async function EditEventPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, org] = await Promise.all([params, requireAuthenticatedOrg()]);
  const result = await getEventWithOwnershipCheck(id, org.id);

  if (result.status !== "ok" || !result.event) {
    notFound();
  }

  const event = result.event;

  return (
    <EventForm
      mode="edit"
      defaultOrganizerName={org.name}
      defaultContactEmail={org.email}
      defaultContactPhone={org.phone}
      initialEvent={{
        id: event.id,
        name: event.name,
        category: event.category,
        description: event.description,
        startTimeIso: event.startTime.toISOString(),
        endTimeIso: event.endTime.toISOString(),
        isOnline: event.isOnline,
        venue: event.venue ?? "",
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone ?? "",
        bannerUrl: event.bannerUrl,
        logoUrl: event.logoUrl,
        galleryUrls: event.galleryUrls ?? [],
        promoVideoUrl: event.promoVideoUrl ?? "",
        status: event.status,
        hasCustomLandingPage: Boolean(event.landingPageConfig),
      }}
    />
  );
}

export default function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-16 w-72 rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <EditEventPageContent params={params} />
    </Suspense>
  );
}
