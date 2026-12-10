import "server-only";
import { prisma } from "@/lib/db";
import type { DashboardData, DashboardEventItem } from "@/types/dashboard";

const EVENT_LIST_SELECT = {
  id: true,
  name: true,
  slug: true,
  category: true,
  status: true,
  startTime: true,
  endTime: true,
  venue: true,
  isOnline: true,
  isTakenDown: true,
  _count: {
    select: {
      registrations: true,
    },
  },
} as const;

function serializeEventItem(event: {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  startTime: Date;
  endTime: Date;
  venue: string | null;
  isOnline: boolean;
  isTakenDown: boolean;
  _count: { registrations: number };
}): DashboardEventItem {
  return {
    id: event.id,
    name: event.name,
    slug: event.slug,
    category: event.category,
    status: event.status,
    startTime: event.startTime.toISOString(),
    endTime: event.endTime.toISOString(),
    venue: event.venue,
    isOnline: event.isOnline,
    isTakenDown: event.isTakenDown,
    registrationCount: event._count.registrations,
  };
}

/**
 * Fetches organization-scoped KPI counts, upcoming/past events, and recent registrations.
 * All queries enforce multi-tenant isolation strictly by organizationId.
 */
export async function getOrganizationDashboardData(
  organizationId: string
): Promise<DashboardData> {
  const now = new Date();

  const [
    totalEvents,
    activeEvents,
    totalRegistrations,
    upcomingRaw,
    pastRaw,
    recentRegistrationsRaw,
  ] = await Promise.all([
    prisma.event.count({
      where: { organizationId },
    }),
    prisma.event.count({
      where: {
        organizationId,
        status: "PUBLISHED",
        isTakenDown: false,
        endTime: { gte: now },
      },
    }),
    prisma.registration.count({
      where: {
        event: { organizationId },
      },
    }),
    prisma.event.findMany({
      where: {
        organizationId,
        endTime: { gte: now },
      },
      orderBy: { startTime: "asc" },
      select: EVENT_LIST_SELECT,
    }),
    prisma.event.findMany({
      where: {
        organizationId,
        endTime: { lt: now },
      },
      orderBy: { startTime: "desc" },
      select: EVENT_LIST_SELECT,
    }),
    prisma.registration.findMany({
      where: {
        event: { organizationId },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        registrationCode: true,
        participantName: true,
        participantEmail: true,
        ticketCategoryName: true,
        createdAt: true,
        event: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    }),
  ]);

  return {
    stats: {
      totalEvents,
      activeEvents,
      totalRegistrations,
    },
    upcomingEvents: upcomingRaw.map(serializeEventItem),
    pastEvents: pastRaw.map(serializeEventItem),
    recentRegistrations: recentRegistrationsRaw.map((reg) => ({
      id: reg.id,
      registrationCode: reg.registrationCode,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      ticketCategoryName: reg.ticketCategoryName,
      createdAt: reg.createdAt.toISOString(),
      event: reg.event,
    })),
  };
}
