import type {
  LandingPageConfig,
  LandingPageEventContext,
  LandingPageSection,
  LandingPageSectionType,
} from "@/types/landing-page";

export const SECTION_TYPE_META: Record<
  LandingPageSectionType,
  { label: string; description: string }
> = {
  about: {
    label: "About the Event",
    description: "Event narrative and key bullet highlights",
  },
  schedule: {
    label: "Event Schedule",
    description: "Agenda timeline with session titles & times",
  },
  speakers: {
    label: "Speakers / Guests",
    description: "Speaker profiles with role, bio & portrait photo",
  },
  sponsors: {
    label: "Sponsors",
    description: "Partner logos, sponsorship tiers & links",
  },
  venue: {
    label: "Venue Details",
    description: "Location or online link, notes & Google Maps URL",
  },
  faqs: {
    label: "FAQs",
    description: "Collapsible frequently asked questions",
  },
  contact: {
    label: "Contact Information",
    description: "Organizer email, phone, website & notes",
  },
};

export const PRIMARY_COLOR_PRESETS = [
  { name: "Cobalt Blue", value: "#2563eb" },
  { name: "Indigo", value: "#4f46e5" },
  { name: "Emerald", value: "#059669" },
  { name: "Rose", value: "#e11d48" },
  { name: "Amber", value: "#d97706" },
  { name: "Obsidian", value: "#18181b" },
] as const;

export const BACKGROUND_PRESETS = [
  { name: "Clean White", value: "#ffffff", previewClass: "bg-white border-zinc-200" },
  { name: "Soft Gray", value: "#f8fafc", previewClass: "bg-slate-50 border-slate-200" },
  { name: "Dark Mode", value: "#09090b", previewClass: "bg-zinc-950 border-zinc-800 text-white" },
] as const;

export function createSectionId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultSection(
  type: LandingPageSectionType,
  event: LandingPageEventContext
): LandingPageSection {
  switch (type) {
    case "about":
      return {
        id: createSectionId("about"),
        type: "about",
        enabled: true,
        title: "About the Event",
        data: {
          description: event.description,
          highlights: [
            `Curated ${event.category.toLowerCase()} experience hosted by ${event.organizerName}`,
            "Interactive networking and live Q&A sessions",
            "Free entry with instant registration confirmation",
          ],
        },
      };

    case "schedule":
      return {
        id: createSectionId("schedule"),
        type: "schedule",
        enabled: true,
        title: "Event Schedule",
        data: {
          items: [
            {
              id: createSectionId("sched"),
              time: "10:00 AM",
              title: "Check-in & Welcome Keynote",
              description: `Opening remarks by ${event.organizerName} and event overview.`,
            },
          ],
        },
      };

    case "speakers":
      return {
        id: createSectionId("speakers"),
        type: "speakers",
        enabled: true,
        title: "Speakers & Guests",
        data: {
          items: [
            {
              id: createSectionId("spk"),
              name: "Featured Speaker",
              role: "Guest Speaker",
              bio: "Add speaker bio and session topic highlights here.",
              imageUrl: null,
            },
          ],
        },
      };

    case "sponsors":
      return {
        id: createSectionId("sponsors"),
        type: "sponsors",
        enabled: true,
        title: "Sponsors & Partners",
        data: {
          items: [
            {
              id: createSectionId("spn"),
              name: event.organizerName,
              tier: "Host Partner",
              logoUrl: event.logoUrl,
              websiteUrl: "",
            },
          ],
        },
      };

    case "venue":
      return {
        id: createSectionId("venue"),
        type: "venue",
        enabled: true,
        title: event.isOnline ? "How to Join" : "Venue Details",
        data: {
          venueName: event.isOnline ? "Online Stream" : event.venue,
          addressOrLink: event.venue,
          notes: event.isOnline
            ? "Access instructions and joining link details are shared after registration."
            : "Doors open 30 minutes before the scheduled start time.",
          mapUrl: "",
        },
      };

    case "faqs":
      return {
        id: createSectionId("faqs"),
        type: "faqs",
        enabled: true,
        title: "Frequently Asked Questions",
        data: {
          items: [
            {
              id: createSectionId("faq"),
              question: "Is registration free for attendees?",
              answer:
                "Yes, all tickets for this event are completely free. Reserve your seat before capacity fills up.",
            },
            {
              id: createSectionId("faq"),
              question: "How do I receive my registration confirmation?",
              answer:
                "You will receive an instant confirmation ID on-screen and via email right after registering.",
            },
          ],
        },
      };

    case "contact":
      return {
        id: createSectionId("contact"),
        type: "contact",
        enabled: true,
        title: "Contact & Support",
        data: {
          email: event.contactEmail,
          phone: event.contactPhone ?? "",
          websiteUrl: "",
          note: `Have questions? Reach out directly to ${event.organizerName}.`,
        },
      };
  }
}

/**
 * Generates an initial, pre-filled landing page configuration from Module 3 event data.
 */
export function createDefaultLandingPageConfig(
  event: LandingPageEventContext
): LandingPageConfig {
  return {
    template: "modern",
    theme: {
      primaryColor: "#2563eb",
      backgroundColor: "#ffffff",
      fontFamily: "sans",
    },
    hero: {
      heading: event.name,
      subheading: `Hosted by ${event.organizerName} · ${event.category}`,
      bannerUrl: event.bannerUrl,
      ctaText: "Register Now",
    },
    sections: [
      createDefaultSection("about", event),
      createDefaultSection("schedule", event),
      createDefaultSection("venue", event),
      createDefaultSection("faqs", event),
      createDefaultSection("contact", event),
    ],
  };
}
