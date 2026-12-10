import type {
  RegistrationAvailability,
  RegistrationClosedReason,
  TicketCategoryItem,
} from "@/types/tickets";

export interface AvailabilityCategoryInput {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  order: number;
  registeredCount: number;
}

export interface AvailabilityEventInput {
  status?: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  maxRegistrations: number | null;
  registrationStartDate: string | Date | null;
  registrationEndDate: string | Date | null;
  totalRegistrations?: number;
  ticketCategories: AvailabilityCategoryInput[];
}

function toValidDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

/**
 * Pure helper computing open/closed state, total remaining seats, and per-category availability.
 * Shared across server capacity checks, Ticket Manager UI, and public/preview landing pages.
 */
export function computeRegistrationAvailability(
  event: AvailabilityEventInput,
  now: Date = new Date()
): RegistrationAvailability {
  const orderedInputs = [...event.ticketCategories].sort(
    (a, b) => a.order - b.order
  );

  const sumCategoryRegistrations = orderedInputs.reduce(
    (sum, cat) => sum + Math.max(0, cat.registeredCount),
    0
  );
  const totalRegistered = Math.max(
    0,
    event.totalRegistrations ?? sumCategoryRegistrations
  );

  const hasCategories = orderedInputs.length > 0;
  const sumCategoryQuantities = orderedInputs.reduce(
    (sum, cat) => sum + Math.max(0, cat.quantity),
    0
  );

  let effectiveCapacity: number | null = null;
  if (event.maxRegistrations !== null && hasCategories) {
    effectiveCapacity = Math.min(event.maxRegistrations, sumCategoryQuantities);
  } else if (event.maxRegistrations !== null) {
    effectiveCapacity = event.maxRegistrations;
  } else if (hasCategories) {
    effectiveCapacity = sumCategoryQuantities;
  }

  const totalRemaining =
    effectiveCapacity !== null
      ? Math.max(0, effectiveCapacity - totalRegistered)
      : null;

  const categories: TicketCategoryItem[] = orderedInputs.map((cat) => {
    const registeredCount = Math.max(0, cat.registeredCount);
    const categoryRemaining = Math.max(0, cat.quantity - registeredCount);
    // Cap per-category availability by overall remaining capacity so no tier overstates available seats.
    const remainingSeats =
      totalRemaining !== null
        ? Math.min(categoryRemaining, totalRemaining)
        : categoryRemaining;

    return {
      id: cat.id,
      name: cat.name,
      description: cat.description,
      quantity: cat.quantity,
      order: cat.order,
      registeredCount,
      remainingSeats,
      isSoldOut: remainingSeats === 0,
    };
  });

  const startDate = toValidDate(event.registrationStartDate);
  const endDate = toValidDate(event.registrationEndDate);

  let closedReason: RegistrationClosedReason | null = null;

  if (event.status === "CANCELLED") {
    closedReason = "EVENT_CANCELLED";
  } else if (event.status === "CLOSED") {
    closedReason = "CLOSED_BY_ORGANIZER";
  } else if (startDate && now.getTime() < startDate.getTime()) {
    closedReason = "NOT_STARTED";
  } else if (endDate && now.getTime() > endDate.getTime()) {
    closedReason = "ENDED";
  } else if (totalRemaining !== null && totalRemaining === 0) {
    closedReason =
      hasCategories && categories.every((cat) => cat.isSoldOut)
        ? "ALL_CATEGORIES_FULL"
        : "EVENT_FULL";
  } else if (hasCategories && categories.every((cat) => cat.isSoldOut)) {
    closedReason = "ALL_CATEGORIES_FULL";
  }

  return {
    isRegistrationOpen: closedReason === null,
    closedReason,
    totalRegistered,
    totalRemaining,
    effectiveCapacity,
    maxRegistrations: event.maxRegistrations,
    registrationStartDate: startDate ? startDate.toISOString() : null,
    registrationEndDate: endDate ? endDate.toISOString() : null,
    categories,
  };
}
