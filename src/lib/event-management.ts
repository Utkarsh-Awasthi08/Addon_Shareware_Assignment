import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  resolveEventTicketSettings,
  type OwnedEventRecord,
} from "@/lib/events";
import {
  extractStoredFormValues,
  parseStoredFormEntries,
} from "@/lib/registrationHelpers";
import type {
  CategoryBreakdownItem,
  EventParticipantsFilterParams,
  EventParticipantsResponse,
  EventParticipantsStats,
  ParticipantRecord,
  RegistrationsOverTimePoint,
} from "@/types/event-management";

const ISO_DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDayStart(dateStr?: string): Date | undefined {
  if (!dateStr || !ISO_DAY_REGEX.test(dateStr.trim())) return undefined;
  const parsed = new Date(`${dateStr.trim()}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) ? parsed : undefined;
}

function parseDayEnd(dateStr?: string): Date | undefined {
  if (!dateStr || !ISO_DAY_REGEX.test(dateStr.trim())) return undefined;
  const parsed = new Date(`${dateStr.trim()}T23:59:59.999Z`);
  return Number.isFinite(parsed.getTime()) ? parsed : undefined;
}

export function parseParticipantFilters(
  searchParams: URLSearchParams
): EventParticipantsFilterParams {
  const search = searchParams.get("search")?.trim() || undefined;
  const ticketCategoryId =
    searchParams.get("ticketCategoryId")?.trim() || undefined;
  const dateFromRaw = searchParams.get("dateFrom")?.trim() || undefined;
  const dateToRaw = searchParams.get("dateTo")?.trim() || undefined;

  return {
    search,
    ticketCategoryId,
    dateFrom: dateFromRaw && ISO_DAY_REGEX.test(dateFromRaw) ? dateFromRaw : undefined,
    dateTo: dateToRaw && ISO_DAY_REGEX.test(dateToRaw) ? dateToRaw : undefined,
  };
}

export async function getEventStatsAndParticipants(
  event: OwnedEventRecord,
  filters: EventParticipantsFilterParams = {}
): Promise<EventParticipantsResponse> {
  const where: Prisma.RegistrationWhereInput = {
    eventId: event.id,
  };

  if (filters.search) {
    where.OR = [
      { participantName: { contains: filters.search, mode: "insensitive" } },
      { participantEmail: { contains: filters.search, mode: "insensitive" } },
      { participantPhone: { contains: filters.search, mode: "insensitive" } },
      { registrationCode: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  if (filters.ticketCategoryId && filters.ticketCategoryId !== "ALL") {
    where.ticketCategoryId =
      filters.ticketCategoryId === "__none__" ? null : filters.ticketCategoryId;
  }

  const gte = parseDayStart(filters.dateFrom);
  const lte = parseDayEnd(filters.dateTo);
  if (gte || lte) {
    where.createdAt = {
      ...(gte ? { gte } : {}),
      ...(lte ? { lte } : {}),
    };
  }

  const [filteredRows, allTimestamps] = await Promise.all([
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        registrationCode: true,
        participantName: true,
        participantEmail: true,
        participantPhone: true,
        ticketCategoryId: true,
        ticketCategoryName: true,
        formData: true,
        createdAt: true,
      },
    }),
    prisma.registration.findMany({
      where: { eventId: event.id },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  const { availability } = resolveEventTicketSettings(event);

  const registrationsPerCategory: CategoryBreakdownItem[] =
    availability.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      quantity: cat.quantity,
      registeredCount: cat.registeredCount,
      remainingSeats: cat.remainingSeats,
      fillPercent:
        cat.quantity > 0
          ? Math.min(100, Math.round((cat.registeredCount / cat.quantity) * 100))
          : 0,
    }));

  const dailyCountsMap = new Map<string, number>();
  for (const row of allTimestamps) {
    const dayKey = row.createdAt.toISOString().slice(0, 10);
    dailyCountsMap.set(dayKey, (dailyCountsMap.get(dayKey) ?? 0) + 1);
  }

  const registrationsOverTime: RegistrationsOverTimePoint[] = Array.from(
    dailyCountsMap.entries()
  ).map(([date, count]) => ({ date, count }));

  const capacityFillPercent =
    availability.effectiveCapacity !== null && availability.effectiveCapacity > 0
      ? Math.min(
          100,
          Math.round(
            (availability.totalRegistered / availability.effectiveCapacity) * 100
          )
        )
      : null;

  const stats: EventParticipantsStats = {
    totalRegistrations: availability.totalRegistered,
    effectiveCapacity: availability.effectiveCapacity,
    totalRemainingSeats: availability.totalRemaining,
    capacityFillPercent,
    isRegistrationOpen: availability.isRegistrationOpen,
    closedReason: availability.closedReason,
    registrationsPerCategory,
    registrationsOverTime,
  };

  const participants: ParticipantRecord[] = filteredRows.map((row) => ({
    id: row.id,
    registrationCode: row.registrationCode,
    participantName: row.participantName,
    participantEmail: row.participantEmail,
    participantPhone: row.participantPhone,
    ticketCategoryId: row.ticketCategoryId,
    ticketCategoryName: row.ticketCategoryName,
    createdAt: row.createdAt.toISOString(),
    entries: parseStoredFormEntries(row.formData),
    values: extractStoredFormValues(row.formData),
  }));

  return {
    stats,
    participants,
    totalMatchingCount: participants.length,
  };
}
