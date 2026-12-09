export const EVENT_CATEGORIES = [
  "Conference",
  "Workshop",
  "Hackathon",
  "Meetup",
  "Cultural",
  "Sports",
  "Webinar",
  "Other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
