import "server-only";
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { createDefaultFormFields } from "@/lib/form-defaults";
import { createDefaultLandingPageConfig } from "@/lib/landing-page-defaults";
import { computeRegistrationAvailability } from "@/lib/registrationAvailability";
import { parseStoredFormEntries } from "@/lib/registrationHelpers";
import { formConfigPayloadSchema } from "@/lib/validations/form";
import { landingPageConfigSchema } from "@/lib/validations/landing-page";
import type { FormFieldConfig } from "@/types/form";
import type {
  LandingPageConfig,
  LandingPageEventContext,
} from "@/types/landing-page";
import type { TicketSettingsResponse } from "@/types/tickets";

const SHARED_EVENT_FIELDS = {
  id: true,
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
  galleryUrls: true,
  promoVideoUrl: true,
  landingPageConfig: true,
  formFields: true,
  maxRegistrations: true,
  registrationStartDate: true,
  registrationEndDate: true,
  status: true,
  isTakenDown: true,
  takedownReason: true,
  createdAt: true,
  updatedAt: true,
  ticketCategories: {
    orderBy: { order: "asc" as const },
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
} satisfies Prisma.EventSelect;

export const EVENT_DETAIL_SELECT = {
  ...SHARED_EVENT_FIELDS,
  organizationId: true,
} satisfies Prisma.EventSelect;

export const PUBLIC_EVENT_SELECT = {
  ...SHARED_EVENT_FIELDS,
  organization: {
    select: {
      name: true,
      logoUrl: true,
    },
  },
} satisfies Prisma.EventSelect;

export type OwnedEventRecord = Prisma.EventGetPayload<{
  select: typeof EVENT_DETAIL_SELECT;
}>;

export type PublicEventRecord = Prisma.EventGetPayload<{
  select: typeof PUBLIC_EVENT_SELECT;
}>;

export type ResolvableEventRecord = Omit<
  PublicEventRecord,
  "organization"
>;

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

/**
 * Fetches a publicly visible event (PUBLISHED, CLOSED, or CANCELLED) by its unique slug.
 * Excludes DRAFT events and never selects private organization fields.
 */
export const getPublicEventBySlug = cache(async (slug: string) => {
  if (typeof slug !== "string") {
    return null;
  }
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return null;
  }

  const event = await prisma.event.findUnique({
    where: { slug: normalizedSlug },
    select: PUBLIC_EVENT_SELECT,
  });

  if (
    !event ||
    (event.status !== "PUBLISHED" &&
      event.status !== "CLOSED" &&
      event.status !== "CANCELLED")
  ) {
    return null;
  }

  return event;
});

export function serializeEventForLandingPage(
  event: ResolvableEventRecord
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
    galleryUrls: event.galleryUrls ?? [],
    promoVideoUrl: event.promoVideoUrl,
    status: event.status,
  };
}

export function resolveEventLandingPageConfig(event: ResolvableEventRecord): {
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

export function resolveEventFormFields(event: ResolvableEventRecord): {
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
  event: ResolvableEventRecord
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

/**
 * Fetches public confirmation details for a registration by its unique registrationCode.
 */
export const getPublicRegistrationByCode = cache(
  async (registrationCode: string) => {
    if (typeof registrationCode !== "string") {
      return null;
    }
    const normalizedCode = registrationCode.trim().toUpperCase();
    if (!normalizedCode) {
      return null;
    }

    const registration = await prisma.registration.findUnique({
      where: { registrationCode: normalizedCode },
      select: {
        id: true,
        registrationCode: true,
        ticketCategoryId: true,
        ticketCategoryName: true,
        participantName: true,
        participantEmail: true,
        participantPhone: true,
        formData: true,
        createdAt: true,
        event: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            date: true,
            startTime: true,
            endTime: true,
            isOnline: true,
            venue: true,
            organizerName: true,
            contactEmail: true,
            contactPhone: true,
            logoUrl: true,
            bannerUrl: true,
            status: true,
          },
        },
      },
    });

    if (
      !registration ||
      registration.event.status === "DRAFT" ||
      registration.event.status === "CANCELLED"
    ) {
      return null;
    }

    return {
      id: registration.id,
      registrationCode: registration.registrationCode,
      ticketCategoryId: registration.ticketCategoryId,
      ticketCategoryName: registration.ticketCategoryName,
      participantName: registration.participantName,
      participantEmail: registration.participantEmail,
      participantPhone: registration.participantPhone,
      entries: parseStoredFormEntries(registration.formData),
      createdAt: registration.createdAt.toISOString(),
      event: {
        id: registration.event.id,
        name: registration.event.name,
        slug: registration.event.slug,
        category: registration.event.category,
        date: registration.event.date.toISOString(),
        startTime: registration.event.startTime.toISOString(),
        endTime: registration.event.endTime.toISOString(),
        isOnline: registration.event.isOnline,
        venue: registration.event.venue,
        organizerName: registration.event.organizerName,
        contactEmail: registration.event.contactEmail,
        contactPhone: registration.event.contactPhone,
        logoUrl: registration.event.logoUrl,
        bannerUrl: registration.event.bannerUrl,
      },
    };
  }
);
