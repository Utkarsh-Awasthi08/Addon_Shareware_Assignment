export interface AdminOverviewStats {
  totalOrganizations: number;
  activeOrganizations: number;
  deactivatedOrganizations: number;
  totalEvents: number;
  publishedEvents: number;
  takenDownEvents: number;
  totalRegistrations: number;
}

export interface AdminOrganizationItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string | null;
  isActive: boolean;
  eventsCount: number;
  registrationsCount: number;
  createdAt: string;
}

export interface AdminEventItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  date: string;
  startTime: string;
  endTime: string;
  isOnline: boolean;
  venue: string;
  isTakenDown: boolean;
  takedownReason: string | null;
  registrationsCount: number;
  createdAt: string;
  organization: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
  };
}

export interface AdminPanelData {
  overview: AdminOverviewStats;
  organizations: AdminOrganizationItem[];
  events: AdminEventItem[];
}
