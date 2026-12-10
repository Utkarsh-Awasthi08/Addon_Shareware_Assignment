import "server-only";
import { prisma } from "@/lib/db";
import { createDefaultFormFields } from "@/lib/form-defaults";
import { createDefaultLandingPageConfig } from "@/lib/landing-page-defaults";
import { computeRegistrationAvailability } from "@/lib/registrationAvailability";
import { formConfigPayloadSchema } from "@/lib/validations/form";
import { landingPageConfigSchema } from "@/lib/validations/landing-page";
import type { FormFieldConfig } from "@/types/form";
import type {
  LandingPageConfig,
  LandingPageEventContext,
} from "@/types/landing-page";
import type { TicketSettingsResponse } from "@/types/tickets";

export const EVENT_DETAIL_SELECT = {
  id: true,
  organizationId: true,
  name: true,
  slug: true,
  description: true,
  category: true,
  date: true,
  startTime: true,
  endTime: true,
  isOnline: true,
  venue: true,
  organizerName: true,
  contactEmail: true,
  contactPhone: true,
  bannerUrl: true,
  logoUrl: true,
  promoVideoUrl: true,
  landingPageConfig: true,
  formFields: true,
  maxRegistrations: true,
  registrationStartDate: true,
  registrationEndDate: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  ticketCategories: {
    orderBy: { order: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      quantity: true,
      order: true,
      _count: {
        select: {
          registrations: true,
        },
      },
    },
  },
  _count: {
    select: {
      registrations: true,
    },
  },
} as const;

export async function getOrganizationEvents(organizationId: string) {
  return prisma.event.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    select: EVENT_DETAIL_SELECT,
  });
}

export async function getEventWithOwnershipCheck(
  eventId: string,
  organizationId: string
) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: EVENT_DETAIL_SELECT,
  });

  if (!event) {
    return { status: "not_found" as const, event: null };
  }

  if (event.organizationId !== organizationId) {
    return { status: "forbidden" as const, event: null };
  }

  return { status: "ok" as const, event };
}

export type OwnedEventRecord = NonNullable<
  Awaited<ReturnType<typeof getEventWithOwnershipCheck>>["event"]
>;

export function serializeEventForLandingPage(
  event: OwnedEventRecord
): LandingPageEventContext {
  return {
    id: event.id,
    name: event.name,
    slug: event.slug,
    category: event.category,
    description: event.description,
    date: event.date.toISOString(),
    startTime: event.startTime.toISOString(),
    endTime: event.endTime.toISOString(),
    isOnline: event.isOnline,
    venue: event.venue,
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    promoVideoUrl: event.promoVideoUrl,
    status: event.status,
  };
}

export function resolveEventLandingPageConfig(event: OwnedEventRecord): {
  config: LandingPageConfig;
  isDefault: boolean;
} {
  const context = serializeEventForLandingPage(event);

  if (event.landingPageConfig) {
    const parsed = landingPageConfigSchema.safeParse(event.landingPageConfig);
    if (parsed.success) {
      return { config: parsed.data, isDefault: false };
    }
  }

  return {
    config: createDefaultLandingPageConfig(context),
    isDefault: true,
  };
}

export function resolveEventFormFields(event: OwnedEventRecord): {
  fields: FormFieldConfig[];
  isDefault: boolean;
} {
  if (Array.isArray(event.formFields)) {
    const parsed = formConfigPayloadSchema.safeParse({
      fields: event.formFields,
    });
    if (parsed.success) {
      return { fields: parsed.data.fields, isDefault: false };
    }
  }

  return {
    fields: createDefaultFormFields(),
    isDefault: true,
  };
}

export function resolveEventTicketSettings(
  event: OwnedEventRecord
): TicketSettingsResponse {
  const availability = computeRegistrationAvailability({
    status: event.status,
    maxRegistrations: event.maxRegistrations,
    registrationStartDate: event.registrationStartDate,
    registrationEndDate: event.registrationEndDate,
    totalRegistrations: event._count.registrations,
    ticketCategories: event.ticketCategories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      quantity: cat.quantity,
      order: cat.order,
      registeredCount: cat._count.registrations,
    })),
  });

  return {
    maxRegistrations: availability.maxRegistrations,
    registrationStartDate: availability.registrationStartDate,
    registrationEndDate: availability.registrationEndDate,
    ticketCategories: availability.categories,
    availability,
  };
}
