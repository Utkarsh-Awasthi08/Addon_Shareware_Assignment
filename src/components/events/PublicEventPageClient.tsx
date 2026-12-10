"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { EventLandingPageRenderer } from "@/components/landing-page/EventLandingPageRenderer";
import type { FormFieldConfig, RegistrationFormData } from "@/types/form";
import type {
  LandingPageConfig,
  LandingPageEventContext,
} from "@/types/landing-page";
import type { RegistrationAvailability } from "@/types/tickets";

interface PublicEventPageClientProps {
  event: LandingPageEventContext;
  landingPageConfig: LandingPageConfig;
  formFields: FormFieldConfig[];
  availability: RegistrationAvailability;
}

class RegistrationSubmissionError extends Error {
  fieldErrors?: Record<string, string>;

  constructor(message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.fieldErrors = fieldErrors;
    this.name = "RegistrationSubmissionError";
  }
}

export function PublicEventPageClient({
  event,
  landingPageConfig,
  formFields,
  availability,
}: PublicEventPageClientProps) {
  const router = useRouter();

  async function handleRegistrationSubmit(
    data: RegistrationFormData,
    ticketCategoryId?: string
  ) {
    const response = await fetch(`/api/public/events/${event.slug}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        formData: data,
        ...(ticketCategoryId ? { ticketCategoryId } : {}),
      }),
    });

    const payload = (await response.json()) as {
      registration?: { registrationCode: string };
      error?: string;
      fieldErrors?: Record<string, string>;
    };

    if (!response.ok || !payload.registration) {
      if (response.status === 409) {
        router.refresh();
      }
      const message =
        payload.error ?? "Unable to complete registration. Please try again.";
      toast.error(message);
      throw new RegistrationSubmissionError(message, payload.fieldErrors);
    }

    toast.success("You're registered!", {
      description: `Confirmation ID: ${payload.registration.registrationCode}`,
    });

    router.push(
      `/event/${event.slug}/confirmation/${payload.registration.registrationCode}`
    );
    router.refresh();
  }

  return (
    <EventLandingPageRenderer
      event={event}
      config={landingPageConfig}
      formFields={formFields}
      availability={availability}
      isPreview={false}
      onRegisterSubmit={handleRegistrationSubmit}
    />
  );
}
