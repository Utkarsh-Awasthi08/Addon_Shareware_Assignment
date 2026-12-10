import { z } from "zod";

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

function isSafeImagePathOrUrl(value: string): boolean {
  if (value.startsWith("/api/uploads/") || value.startsWith("/uploads/")) {
    return !value.includes("..");
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const optionalImageUrlSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine(
    (value) => value === null || isSafeImagePathOrUrl(value),
    "Invalid image URL"
  );

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine(
    (value) => value === "" || isSafeHttpUrl(value),
    "Please enter a valid http:// or https:// URL"
  );

const aboutSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("about"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    description: z.string().trim().max(5000),
    highlights: z.array(z.string().trim().max(240)).max(15),
  }),
});

const scheduleSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("schedule"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          time: z.string().trim().max(80),
          title: z.string().trim().min(1, "Schedule title is required").max(160),
          description: z.string().trim().max(1000),
        })
      )
      .max(50),
  }),
});

const speakersSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("speakers"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          name: z.string().trim().min(1, "Speaker name is required").max(120),
          role: z.string().trim().max(140),
          bio: z.string().trim().max(1000),
          imageUrl: optionalImageUrlSchema,
        })
      )
      .max(40),
  }),
});

const sponsorsSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("sponsors"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          name: z.string().trim().min(1, "Sponsor name is required").max(120),
          tier: z.string().trim().max(80),
          logoUrl: optionalImageUrlSchema,
          websiteUrl: optionalHttpUrlSchema,
        })
      )
      .max(40),
  }),
});

const venueSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("venue"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    venueName: z.string().trim().max(200),
    addressOrLink: z.string().trim().max(500),
    notes: z.string().trim().max(1000),
    mapUrl: optionalHttpUrlSchema,
  }),
});

const faqsSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("faqs"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          question: z.string().trim().min(1, "Question is required").max(300),
          answer: z.string().trim().min(1, "Answer is required").max(2000),
        })
      )
      .max(40),
  }),
});

const contactSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.literal("contact"),
  enabled: z.boolean(),
  title: z.string().trim().min(1, "Section title is required").max(120),
  data: z.object({
    email: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
        "Please enter a valid contact email"
      ),
    phone: z.string().trim().max(40),
    websiteUrl: optionalHttpUrlSchema,
    note: z.string().trim().max(1000),
  }),
});

export const landingPageSectionSchema = z.discriminatedUnion("type", [
  aboutSectionSchema,
  scheduleSectionSchema,
  speakersSectionSchema,
  sponsorsSectionSchema,
  venueSectionSchema,
  faqsSectionSchema,
  contactSectionSchema,
]);

export const landingPageConfigSchema = z.object({
  template: z.enum(["modern", "classic", "minimal"]),
  theme: z.object({
    primaryColor: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, "Primary color must be a 6-digit hex code"),
    backgroundColor: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, "Background color must be a 6-digit hex code"),
    fontFamily: z.enum(["sans", "serif", "mono"]),
  }),
  hero: z.object({
    heading: z
      .string()
      .trim()
      .min(2, "Hero heading must be at least 2 characters")
      .max(160, "Hero heading must be 160 characters or fewer"),
    subheading: z.string().trim().max(320),
    bannerUrl: optionalImageUrlSchema,
    ctaText: z
      .string()
      .trim()
      .min(1, "CTA button text is required")
      .max(50, "CTA text must be 50 characters or fewer"),
  }),
  sections: z.array(landingPageSectionSchema).max(25),
});

export type ValidatedLandingPageConfig = z.infer<
  typeof landingPageConfigSchema
>;
