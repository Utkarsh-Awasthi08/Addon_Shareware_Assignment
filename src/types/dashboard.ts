export type EventStatusValue = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

export interface DashboardStats {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
}

export interface DashboardEventItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: EventStatusValue;
  startTime: string;
  endTime: string;
  venue: string | null;
  isOnline: boolean;
  isTakenDown: boolean;
  registrationCount: number;
}

export interface DashboardRecentRegistration {
  id: string;
  registrationCode: string;
  participantName: string | null;
  participantEmail: string | null;
  ticketCategoryName: string | null;
  createdAt: string;
  event: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface DashboardData {
  stats: DashboardStats;
  upcomingEvents: DashboardEventItem[];
  pastEvents: DashboardEventItem[];
  recentRegistrations: DashboardRecentRegistration[];
}
