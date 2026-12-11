import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TicketManager } from "@/components/tickets/TicketManager";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";
import {
  getEventWithOwnershipCheck,
  resolveEventTicketSettings,
} from "@/lib/events";

export const metadata: Metadata = {
  title: "Ticket Categories & Capacity",
  description:
    "Configure free ticket categories, seat limits, and registration dates.",
};

async function TicketsPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, org] = await Promise.all([params, requireAuthenticatedOrg()]);
  const result = await getEventWithOwnershipCheck(id, org.id);

  if (result.status !== "ok" || !result.event) {
    notFound();
  }

  const settings = resolveEventTicketSettings(result.event);

  return (
    <TicketManager
      eventId={result.event.id}
      eventName={result.event.name}
      eventStartTime={result.event.startTime.toISOString()}
      eventStatus={result.event.status}
      totalEventRegistrations={result.event._count.registrations}
      initialSettings={settings}
    />
  );
}

export default function EventTicketsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <TicketsPageContent params={params} />
    </Suspense>
  );
}
