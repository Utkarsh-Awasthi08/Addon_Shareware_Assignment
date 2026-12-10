export type RegistrationClosedReason =
  | "NOT_STARTED"
  | "ENDED"
  | "EVENT_FULL"
  | "ALL_CATEGORIES_FULL"
  | "CLOSED_BY_ORGANIZER"
  | "EVENT_CANCELLED";

export interface TicketCategoryItem {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  order: number;
  registeredCount: number;
  remainingSeats: number;
  isSoldOut: boolean;
}

export interface RegistrationAvailability {
  isRegistrationOpen: boolean;
  closedReason: RegistrationClosedReason | null;
  totalRegistered: number;
  totalRemaining: number | null;
  effectiveCapacity: number | null;
  maxRegistrations: number | null;
  registrationStartDate: string | null;
  registrationEndDate: string | null;
  categories: TicketCategoryItem[];
}

export interface TicketSettingsResponse {
  maxRegistrations: number | null;
  registrationStartDate: string | null;
  registrationEndDate: string | null;
  ticketCategories: TicketCategoryItem[];
  availability: RegistrationAvailability;
}

export interface TicketCategoryPreset {
  name: string;
  description: string;
  quantity: number;
}

export const TICKET_CATEGORY_PRESETS: TicketCategoryPreset[] = [
  {
    name: "General",
    description: "Standard free admission pass for all attendees.",
    quantity: 100,
  },
  {
    name: "Student Pass",
    description: "Reserved seats for currently enrolled students.",
    quantity: 50,
  },
  {
    name: "VIP",
    description: "Priority seating and front-row speaker access.",
    quantity: 25,
  },
];
