import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type {
  AdminEventItem,
  AdminOrganizationItem,
  AdminOverviewStats,
  AdminPanelData,
} from "@/types/admin";

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const [
    totalOrganizations,
    activeOrganizations,
    totalEvents,
    publishedEvents,
    takenDownEvents,
    totalRegistrations,
  ] = await Promise.all([
    prisma.organization.count(),
    prisma.organization.count({ where: { isActive: true } }),
    prisma.event.count(),
    prisma.event.count({ where: { status: "PUBLISHED", isTakenDown: false } }),
    prisma.event.count({ where: { isTakenDown: true } }),
    prisma.registration.count(),
  ]);

  return {
    totalOrganizations,
    activeOrganizations,
    deactivatedOrganizations: Math.max(
      0,
      totalOrganizations - activeOrganizations
    ),
    totalEvents,
    publishedEvents,
    takenDownEvents,
    totalRegistrations,
  };
}

export async function getAdminOrganizations(
  search?: string
): Promise<AdminOrganizationItem[]> {
  const trimmed = search?.trim();
  const where: Prisma.OrganizationWhereInput = trimmed
    ? {
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { email: { contains: trimmed, mode: "insensitive" } },
          { phone: { contains: trimmed, mode: "insensitive" } },
        ],
      }
    : {};

  const rows = await prisma.organization.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      logoUrl: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: { events: true },
      },
      events: {
        select: {
          _count: {
            select: { registrations: true },
          },
        },
      },
    },
  });

  return rows.map((org) => ({
    id: org.id,
    name: org.name,
    email: org.email,
    phone: org.phone,
    logoUrl: org.logoUrl,
    isActive: org.isActive,
    eventsCount: org._count.events,
    registrationsCount: org.events.reduce(
      (sum, ev) => sum + ev._count.registrations,
      0
    ),
    createdAt: org.createdAt.toISOString(),
  }));
}

export async function getAdminEvents(
  search?: string
): Promise<AdminEventItem[]> {
  const trimmed = search?.trim();
  const where: Prisma.EventWhereInput = trimmed
    ? {
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { slug: { contains: trimmed, mode: "insensitive" } },
          { category: { contains: trimmed, mode: "insensitive" } },
          { organization: { name: { contains: trimmed, mode: "insensitive" } } },
          { organization: { email: { contains: trimmed, mode: "insensitive" } } },
        ],
      }
    : {};

  const rows = await prisma.event.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      status: true,
      date: true,
      startTime: true,
      endTime: true,
      isOnline: true,
      venue: true,
      isTakenDown: true,
      takedownReason: true,
      createdAt: true,
      _count: {
        select: { registrations: true },
      },
      organization: {
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
        },
      },
    },
  });

  return rows.map((ev) => ({
    id: ev.id,
    name: ev.name,
    slug: ev.slug,
    category: ev.category,
    status: ev.status,
    date: ev.date.toISOString(),
    startTime: ev.startTime.toISOString(),
    endTime: ev.endTime.toISOString(),
    isOnline: ev.isOnline,
    venue: ev.venue,
    isTakenDown: ev.isTakenDown,
    takedownReason: ev.takedownReason,
    registrationsCount: ev._count.registrations,
    createdAt: ev.createdAt.toISOString(),
    organization: ev.organization,
  }));
}

export async function getAdminPanelData(): Promise<AdminPanelData> {
  const [overview, organizations, events] = await Promise.all([
    getAdminOverviewStats(),
    getAdminOrganizations(),
    getAdminEvents(),
  ]);

  return {
    overview,
    organizations,
    events,
  };
}
