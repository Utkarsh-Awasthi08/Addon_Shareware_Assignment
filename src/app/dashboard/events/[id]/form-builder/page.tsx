import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormBuilder } from "@/components/forms/FormBuilder";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";
import {
  getEventWithOwnershipCheck,
  resolveEventFormFields,
} from "@/lib/events";

export const metadata: Metadata = {
  title: "Registration Form Builder",
  description:
    "Configure dynamic registration fields, types, options, and validation rules.",
};

async function FormBuilderPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, org] = await Promise.all([params, requireAuthenticatedOrg()]);
  const result = await getEventWithOwnershipCheck(id, org.id);

  if (result.status !== "ok" || !result.event) {
    notFound();
  }

  const { fields, isDefault } = resolveEventFormFields(result.event);

  return (
    <FormBuilder
      eventId={result.event.id}
      eventName={result.event.name}
      initialFields={fields}
      initialIsDefault={isDefault}
    />
  );
}

export default function EventFormBuilderPage({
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
            <Skeleton className="h-[520px] rounded-xl lg:col-span-7" />
            <Skeleton className="h-[520px] rounded-xl lg:col-span-5" />
          </div>
        </div>
      }
    >
      <FormBuilderPageContent params={params} />
    </Suspense>
  );
}
