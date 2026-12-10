import type { StoredFormEntry } from "@/lib/registrationHelpers";
import type { RegistrationClosedReason } from "@/types/tickets";

export interface ParticipantRecord {
  id: string;
  registrationCode: string;
  participantName: string | null;
  participantEmail: string | null;
  participantPhone: string | null;
  ticketCategoryId: string | null;
  ticketCategoryName: string | null;
  createdAt: string;
  entries: StoredFormEntry[];
  values: Record<string, unknown>;
}

export interface CategoryBreakdownItem {
  id: string;
  name: string;
  quantity: number;
  registeredCount: number;
  remainingSeats: number;
  fillPercent: number;
}

export interface RegistrationsOverTimePoint {
  date: string;
  count: number;
}

export interface EventParticipantsStats {
  totalRegistrations: number;
  effectiveCapacity: number | null;
  totalRemainingSeats: number | null;
  capacityFillPercent: number | null;
  isRegistrationOpen: boolean;
  closedReason: RegistrationClosedReason | null;
  registrationsPerCategory: CategoryBreakdownItem[];
  registrationsOverTime: RegistrationsOverTimePoint[];
}

export interface EventParticipantsFilterParams {
  search?: string;
  ticketCategoryId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface EventParticipantsResponse {
  stats: EventParticipantsStats;
  participants: ParticipantRecord[];
  totalMatchingCount: number;
}
