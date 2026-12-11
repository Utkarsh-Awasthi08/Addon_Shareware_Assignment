import { z } from "zod";

function isValidIsoDateString(value: string): boolean {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime());
}

const optionalDateStringSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine(
    (value) => value === null || isValidIsoDateString(value),
    "Please enter a valid date and time"
  );

export const ticketCategoryInputSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(80, "Category name must be 80 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or fewer")
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  quantity: z
    .number({ error: "Seat quantity must be a number" })
    .int("Seat quantity must be a whole number")
    .min(1, "Seat quantity must be at least 1")
    .max(1_000_000, "Seat quantity is too large"),
  order: z.number().int().min(0).optional().default(0),
});

export const ticketsConfigPayloadSchema = z
  .object({
    maxRegistrations: z
      .number({ error: "Maximum registrations must be a number" })
      .int("Maximum registrations must be a whole number")
      .min(1, "Maximum registrations must be at least 1")
      .max(1_000_000, "Maximum registrations limit is too large")
      .nullable()
      .optional()
      .transform((value) => (value === undefined ? null : value)),
    registrationStartDate: optionalDateStringSchema,
    registrationEndDate: optionalDateStringSchema,
    ticketCategories: z
      .array(ticketCategoryInputSchema)
      .max(25, "An event can have at most 25 ticket categories"),
  })
  .superRefine((data, ctx) => {
    if (data.registrationStartDate && data.registrationEndDate) {
      const start = new Date(data.registrationStartDate);
      const end = new Date(data.registrationEndDate);
      if (end.getTime() <= start.getTime()) {
        ctx.addIssue({
          code: "custom",
          path: ["registrationEndDate"],
          message: "Registration end date must be after the start date.",
        });
      }
    }

    const seenNames = new Set<string>();
    data.ticketCategories.forEach((cat, index) => {
      const normalized = cat.name.toLowerCase();
      if (seenNames.has(normalized)) {
        ctx.addIssue({
          code: "custom",
          path: ["ticketCategories", index, "name"],
          message: `Duplicate ticket category name "${cat.name}".`,
        });
      }
      seenNames.add(normalized);
    });

    if (data.maxRegistrations !== null && data.ticketCategories.length > 0) {
      const totalCategorySeats = data.ticketCategories.reduce(
        (sum, cat) => sum + cat.quantity,
        0
      );
      if (totalCategorySeats > data.maxRegistrations) {
        ctx.addIssue({
          code: "custom",
          path: ["maxRegistrations"],
          message: `Total seats across ticket categories (${totalCategorySeats}) cannot exceed the maximum registration limit (${data.maxRegistrations}).`,
        });
      }
    }
  })
  .transform((data) => ({
    maxRegistrations: data.maxRegistrations,
    registrationStartDate: data.registrationStartDate
      ? new Date(data.registrationStartDate)
      : null,
    registrationEndDate: data.registrationEndDate
      ? new Date(data.registrationEndDate)
      : null,
    ticketCategories: data.ticketCategories.map((cat, index) => ({
      ...cat,
      order: index,
    })),
  }));

export type ValidatedTicketsConfigPayload = z.infer<
  typeof ticketsConfigPayloadSchema
>;

export interface RegistrationWindowValidationError {
  field: "registrationStartDate" | "registrationEndDate";
  message: string;
}

/**
 * Ensures `registrationStartDate < registrationEndDate < eventStartTime`.
 */
export function validateRegistrationWindowAgainstEvent(
  registrationStartDate: Date | null,
  registrationEndDate: Date | null,
  eventStartTime: Date
): RegistrationWindowValidationError | null {
  const eventMs = eventStartTime.getTime();

  if (
    registrationStartDate &&
    registrationEndDate &&
    registrationEndDate.getTime() <= registrationStartDate.getTime()
  ) {
    return {
      field: "registrationEndDate",
      message: "Registration end date must be after the start date.",
    };
  }

  if (registrationStartDate && registrationStartDate.getTime() >= eventMs) {
    return {
      field: "registrationStartDate",
      message:
        "Registration start date must be before the event start date and time.",
    };
  }

  if (registrationEndDate && registrationEndDate.getTime() >= eventMs) {
    return {
      field: "registrationEndDate",
      message:
        "Registration end date must be before the event start date and time.",
    };
  }

  return null;
}
