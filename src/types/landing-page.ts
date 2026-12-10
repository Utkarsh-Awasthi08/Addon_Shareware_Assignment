export type LandingPageTemplate = "modern" | "classic" | "minimal";
export type LandingPageFontFamily = "sans" | "serif" | "mono";

export type LandingPageSectionType =
  | "about"
  | "schedule"
  | "speakers"
  | "sponsors"
  | "venue"
  | "faqs"
  | "contact";

export interface LandingPageTheme {
  primaryColor: string;
  backgroundColor: string;
  fontFamily: LandingPageFontFamily;
}

export interface LandingPageHero {
  heading: string;
  subheading: string;
  bannerUrl: string | null;
  ctaText: string;
}

export interface AboutSectionData {
  description: string;
  highlights: string[];
}

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  description: string;
}

export interface ScheduleSectionData {
  items: ScheduleItem[];
}

export interface SpeakerItem {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string | null;
}

export interface SpeakersSectionData {
  items: SpeakerItem[];
}

export interface SponsorItem {
  id: string;
  name: string;
  tier: string;
  logoUrl: string | null;
  websiteUrl: string;
}

export interface SponsorsSectionData {
  items: SponsorItem[];
}

export interface VenueSectionData {
  venueName: string;
  addressOrLink: string;
  notes: string;
  mapUrl: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqsSectionData {
  items: FaqItem[];
}

export interface ContactSectionData {
  email: string;
  phone: string;
  websiteUrl: string;
  note: string;
}

export type LandingPageSection =
  | {
      id: string;
      type: "about";
      enabled: boolean;
      title: string;
      data: AboutSectionData;
    }
  | {
      id: string;
      type: "schedule";
      enabled: boolean;
      title: string;
      data: ScheduleSectionData;
    }
  | {
      id: string;
      type: "speakers";
      enabled: boolean;
      title: string;
      data: SpeakersSectionData;
    }
  | {
      id: string;
      type: "sponsors";
      enabled: boolean;
      title: string;
      data: SponsorsSectionData;
    }
  | {
      id: string;
      type: "venue";
      enabled: boolean;
      title: string;
      data: VenueSectionData;
    }
  | {
      id: string;
      type: "faqs";
      enabled: boolean;
      title: string;
      data: FaqsSectionData;
    }
  | {
      id: string;
      type: "contact";
      enabled: boolean;
      title: string;
      data: ContactSectionData;
    };

export interface LandingPageConfig {
  template: LandingPageTemplate;
  theme: LandingPageTheme;
  hero: LandingPageHero;
  sections: LandingPageSection[];
}

export interface LandingPageEventContext {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  isOnline: boolean;
  venue: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
  galleryUrls: string[];
  promoVideoUrl: string | null;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
}
