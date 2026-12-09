import "server-only";
import { prisma } from "@/lib/db";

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
  status: true,
  createdAt: true,
  updatedAt: true,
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
