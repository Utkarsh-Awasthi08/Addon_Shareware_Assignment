import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPageBuilder } from "@/components/landing-page/LandingPageBuilder";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";
import {
  getEventWithOwnershipCheck,
  resolveEventFormFields,
  resolveEventLandingPageConfig,
  resolveEventTicketSettings,
  serializeEventForLandingPage,
} from "@/lib/events";

export const metadata: Metadata = {
  title: "Landing Page Builder",
  description:
    "Design your event landing page visually with templates, sections, and live preview.",
};

async function BuilderPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, org] = await Promise.all([params, requireAuthenticatedOrg()]);
  const result = await getEventWithOwnershipCheck(id, org.id);

  if (result.status !== "ok" || !result.event) {
    notFound();
  }

  const eventContext = serializeEventForLandingPage(result.event);
  const { config, isDefault } = resolveEventLandingPageConfig(result.event);
  const { fields } = resolveEventFormFields(result.event);
  const ticketSettings = resolveEventTicketSettings(result.event);

  return (
    <LandingPageBuilder
      event={eventContext}
      initialConfig={config}
      initialIsDefault={isDefault}
      formFields={fields}
      availability={ticketSettings.availability}
    />
  );
}

export default function EventBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-20 w-full rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-[520px] rounded-xl lg:col-span-5" />
            <Skeleton className="h-[520px] rounded-xl lg:col-span-7" />
          </div>
        </div>
      }
    >
      <BuilderPageContent params={params} />
    </Suspense>
  );
}
