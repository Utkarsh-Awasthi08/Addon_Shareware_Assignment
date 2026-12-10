import { z } from "zod";
import { EVENT_CATEGORIES } from "@/lib/constants/event";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

function toMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const createEventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Event name must be at least 3 characters")
      .max(120, "Event name must be 120 characters or fewer"),
    category: z.enum(EVENT_CATEGORIES, {
      error: "Please select an event category",
    }),
    description: z
      .string()
      .trim()
      .min(20, "Event description must be at least 20 characters")
      .max(5000, "Event description must be 5,000 characters or fewer"),
    date: z
      .string()
      .trim()
      .refine(isValidCalendarDate, "Please enter a valid event date"),
    startTime: z
      .string()
      .trim()
      .regex(TIME_REGEX, "Please enter a valid start time (HH:MM)"),
    endTime: z
      .string()
      .trim()
      .regex(TIME_REGEX, "Please enter a valid end time (HH:MM)"),
    timezoneOffsetMinutes: z
      .number()
      .int()
      .min(-840)
      .max(720)
      .optional()
      .default(0),
    isOnline: z.boolean().default(false),
    venue: z
      .string()
      .trim()
      .min(3, "Please provide a venue address or meeting details")
      .max(300, "Venue details must be 300 characters or fewer"),
    organizerName: z
      .string()
      .trim()
      .min(2, "Organizer name must be at least 2 characters")
      .max(100, "Organizer name must be 100 characters or fewer"),
    contactEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Please enter a valid contact email")
      .max(254, "Contact email is too long"),
    contactPhone: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined))
      .refine(
        (value) => !value || /^[+]?[\d\s\-().]{7,20}$/.test(value),
        "Phone number can only include digits, spaces, +, -, and parentheses"
      )
      .refine(
        (value) => !value || value.replace(/\D/g, "").length >= 7,
        "Phone number must contain at least 7 digits"
      ),
    promoVideoUrl: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined))
      .refine(
        (value) => !value || isValidHttpUrl(value),
        "Please enter a valid http:// or https:// video URL"
      ),
  })
  .superRefine((data, ctx) => {
    if (
      TIME_REGEX.test(data.startTime) &&
      TIME_REGEX.test(data.endTime) &&
      toMinutes(data.endTime) <= toMinutes(data.startTime)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after start time",
      });
    }

    if (
      data.isOnline &&
      /^https?:\/\//i.test(data.venue) &&
      !isValidHttpUrl(data.venue)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["venue"],
        message: "Please enter a valid meeting URL",
      });
    }
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;

/**
 * Converts a local date ("YYYY-MM-DD") and time ("HH:MM") plus client timezone offset
 * into exact UTC Date instances for consistent storage and upcoming/past comparisons.
 */
export function buildEventDateTimes(
  dateStr: string,
  startTimeStr: string,
  endTimeStr: string,
  timezoneOffsetMinutes = 0
): { date: Date; startTime: Date; endTime: Date } {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [startHour, startMinute] = startTimeStr.split(":").map(Number);
  const [endHour, endMinute] = endTimeStr.split(":").map(Number);

  const offsetMs = timezoneOffsetMinutes * 60_000;
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0) + offsetMs);
  const startTime = new Date(
    Date.UTC(year, month - 1, day, startHour, startMinute, 0) + offsetMs
  );
  const endTime = new Date(
    Date.UTC(year, month - 1, day, endHour, endMinute, 0) + offsetMs
  );

  return { date, startTime, endTime };
}

export const EVENT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const updateEventStatusSchema = z.object({
  status: z.enum(["PUBLISHED", "DRAFT", "CLOSED", "CANCELLED"], {
    error: "Status must be PUBLISHED, DRAFT, CLOSED, or CANCELLED",
  }),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug must be at least 3 characters")
    .max(80, "Slug must be 80 characters or fewer")
    .regex(
      EVENT_SLUG_REGEX,
      "Slug may only contain lowercase letters, numbers, and single hyphens"
    )
    .optional(),
});

export type UpdateEventStatusInput = z.infer<typeof updateEventStatusSchema>;
