"use client";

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

export function PublicEventPageClient({
  event,
  landingPageConfig,
  formFields,
  availability,
}: PublicEventPageClientProps) {
  /**
   * Prepared client submission handler (Module 7).
   * Module 8 will connect this directly to POST /api/public/events/[slug]/register.
   */
  async function handleRegistrationSubmit(
    data: RegistrationFormData,
    ticketCategoryId?: string
  ) {
    void data;
    void ticketCategoryId;

    toast.success("Registration inputs validated!", {
      description:
        "Submission saving and confirmation emails will be activated in Module 8.",
    });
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
