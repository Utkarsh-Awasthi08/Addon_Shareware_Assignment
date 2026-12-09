import { Suspense } from "react";
import type { Metadata } from "next";
import { CreateEventForm } from "@/components/events/create-event-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create New Event",
  description:
    "Create a new event with schedule, venue details, contact info, and media uploads.",
};

async function CreateEventPageContent() {
  const org = await requireAuthenticatedOrg();

  return (
    <CreateEventForm
      defaultOrganizerName={org.name}
      defaultContactEmail={org.email}
      defaultContactPhone={org.phone}
    />
  );
}

export default function CreateEventPage() {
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
      <CreateEventPageContent />
    </Suspense>
  );
}
