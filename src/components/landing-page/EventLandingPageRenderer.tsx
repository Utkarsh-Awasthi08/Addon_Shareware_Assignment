"use client";

import {
  ArrowRight,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Sparkles,
  User,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { DynamicRegistrationForm } from "@/components/forms/DynamicRegistrationForm";
import { createDefaultFormFields } from "@/lib/form-defaults";
import { getVideoEmbedInfo } from "@/lib/video-embed";
import { cn } from "cn";
import type { FormFieldConfig, RegistrationFormData } from "@/types/form";
import type {
  LandingPageConfig,
  LandingPageEventContext,
  LandingPageFontFamily,
  LandingPageSection,
  LandingPageTemplate,
} from "@/types/landing-page";
import type { RegistrationAvailability } from "@/types/tickets";

interface EventLandingPageRendererProps {
  event: LandingPageEventContext;
  config: LandingPageConfig;
  formFields?: FormFieldConfig[];
  availability?: RegistrationAvailability | null;
  isPreview?: boolean;
  onCtaClick?: () => void;
  onRegisterSubmit?: (
    data: RegistrationFormData,
    ticketCategoryId?: string
  ) => Promise<void> | void;
  registrationSlot?: React.ReactNode;
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
}

function getLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 255;
  return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
}

function getContrastText(hex: string): string {
  return getLuminance(hex) < 145 ? "#ffffff" : "#09090b";
}

function formatHeroDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function formatHeroTimeRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${fmt.format(new Date(startIso))} – ${fmt.format(new Date(endIso))}`;
}

function getFontClass(fontFamily: LandingPageFontFamily): string {
  switch (fontFamily) {
    case "serif":
      return "font-serif";
    case "mono":
      return "font-mono";
    default:
      return "font-sans";
  }
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

interface SurfacePalette {
  isDark: boolean;
  text: string;
  muted: string;
  cardBg: string;
  cardBorder: string;
  subtleBg: string;
  primary: string;
  primaryText: string;
  primaryTint: string;
  primaryBorder: string;
}

function SectionHeading({
  title,
  palette,
  template,
}: {
  title: string;
  palette: SurfacePalette;
  template: LandingPageTemplate;
}) {
  if (template === "classic") {
    return (
      <div className="mb-6 flex items-center gap-3">
        <span
          className="h-6 w-1 rounded-full"
          style={{ backgroundColor: palette.primary }}
        />
        <h2
          className="text-xl font-bold tracking-tight sm:text-2xl"
          style={{ color: palette.text }}
        >
          {title}
        </h2>
      </div>
    );
  }

  if (template === "minimal") {
    return (
      <div className="mb-6 flex items-center gap-4">
        <span
          className="h-px flex-1"
          style={{ backgroundColor: palette.cardBorder }}
        />
        <h2
          className="text-center text-lg font-semibold uppercase tracking-[0.14em] sm:text-xl"
          style={{ color: palette.text }}
        >
          {title}
        </h2>
        <span
          className="h-px flex-1"
          style={{ backgroundColor: palette.cardBorder }}
        />
      </div>
    );
  }

  return (
    <div className="mb-6 space-y-2">
      <div
        className="h-1 w-10 rounded-full"
        style={{ backgroundColor: palette.primary }}
      />
      <h2
        className="text-2xl font-bold tracking-tight sm:text-3xl"
        style={{ color: palette.text }}
      >
        {title}
      </h2>
    </div>
  );
}

function RenderSection({
  section,
  event,
  palette,
  template,
}: {
  section: LandingPageSection;
  event: LandingPageEventContext;
  palette: SurfacePalette;
  template: LandingPageTemplate;
}) {
  const cardStyle: React.CSSProperties = {
    backgroundColor: palette.cardBg,
    borderColor: palette.cardBorder,
  };

  switch (section.type) {
    case "about":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          <div className="rounded-2xl border p-6 sm:p-8" style={cardStyle}>
            {section.data.description && (
              <p
                className="whitespace-pre-line text-sm leading-relaxed sm:text-base"
                style={{ color: palette.text, opacity: 0.9 }}
              >
                {section.data.description}
              </p>
            )}

            {section.data.highlights.filter((h) => h.trim()).length > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {section.data.highlights
                  .filter((h) => h.trim())
                  .map((highlight, index) => (
                    <div
                      key={`${section.id}-hl-${index}`}
                      className="flex items-start gap-2.5 rounded-xl border p-3.5"
                      style={{
                        backgroundColor: palette.subtleBg,
                        borderColor: palette.cardBorder,
                      }}
                    >
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0"
                        style={{ color: palette.primary }}
                      />
                      <span
                        className="text-sm leading-snug"
                        style={{ color: palette.text }}
                      >
                        {highlight}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      );

    case "schedule":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          {section.data.items.length === 0 ? (
            <p className="text-sm" style={{ color: palette.muted }}>
              Schedule details will be announced soon.
            </p>
          ) : (
            <div className="space-y-3">
              {section.data.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-start sm:gap-6"
                  style={cardStyle}
                >
                  <div
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: palette.primaryTint,
                      color: palette.primary,
                    }}
                  >
                    <Clock className="size-3.5" />
                    {item.time || "TBA"}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3
                      className="text-base font-semibold"
                      style={{ color: palette.text }}
                    >
                      {item.title}
                    </h3>
                    {item.description && (
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: palette.muted }}
                      >
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      );

    case "speakers":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          {section.data.items.length === 0 ? (
            <p className="text-sm" style={{ color: palette.muted }}>
              Speaker lineup coming soon.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.data.items.map((speaker) => (
                <div
                  key={speaker.id}
                  className="flex flex-col gap-4 rounded-2xl border p-5"
                  style={cardStyle}
                >
                  <div className="flex items-center gap-3.5">
                    {speaker.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={speaker.imageUrl}
                        alt={speaker.name}
                        className="size-14 shrink-0 rounded-full border object-cover"
                        style={{ borderColor: palette.cardBorder }}
                      />
                    ) : (
                      <div
                        className="flex size-14 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          backgroundColor: palette.primaryTint,
                          color: palette.primary,
                        }}
                      >
                        {getInitials(speaker.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3
                        className="truncate text-base font-semibold"
                        style={{ color: palette.text }}
                      >
                        {speaker.name}
                      </h3>
                      {speaker.role && (
                        <p
                          className="truncate text-xs font-medium"
                          style={{ color: palette.primary }}
                        >
                          {speaker.role}
                        </p>
                      )}
                    </div>
                  </div>
                  {speaker.bio && (
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: palette.muted }}
                    >
                      {speaker.bio}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      );

    case "sponsors":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          {section.data.items.length === 0 ? (
            <p className="text-sm" style={{ color: palette.muted }}>
              Sponsor partnerships coming soon.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.data.items.map((sponsor) => (
                <div
                  key={sponsor.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border p-5"
                  style={cardStyle}
                >
                  <div className="flex items-center gap-3.5">
                    {sponsor.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sponsor.logoUrl}
                        alt={`${sponsor.name} logo`}
                        className="size-12 shrink-0 rounded-lg border bg-white object-contain p-1"
                        style={{ borderColor: palette.cardBorder }}
                      />
                    ) : (
                      <div
                        className="flex size-12 shrink-0 items-center justify-center rounded-lg border text-xs font-bold"
                        style={{
                          backgroundColor: palette.subtleBg,
                          borderColor: palette.cardBorder,
                          color: palette.text,
                        }}
                      >
                        {getInitials(sponsor.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3
                        className="truncate text-sm font-semibold sm:text-base"
                        style={{ color: palette.text }}
                      >
                        {sponsor.name}
                      </h3>
                      {sponsor.tier && (
                        <span
                          className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: palette.primaryTint,
                            color: palette.primary,
                          }}
                        >
                          {sponsor.tier}
                        </span>
                      )}
                    </div>
                  </div>

                  {sponsor.websiteUrl && (
                    <a
                      href={sponsor.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4"
                      style={{ color: palette.primary }}
                    >
                      Visit website
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      );

    case "venue":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          <div
            className="flex flex-col justify-between gap-5 rounded-2xl border p-6 sm:flex-row sm:items-center"
            style={cardStyle}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className="flex size-8 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: palette.primaryTint,
                    color: palette.primary,
                  }}
                >
                  {event.isOnline ? (
                    <Globe className="size-4" />
                  ) : (
                    <MapPin className="size-4" />
                  )}
                </span>
                <h3
                  className="text-base font-semibold sm:text-lg"
                  style={{ color: palette.text }}
                >
                  {section.data.venueName || event.venue}
                </h3>
              </div>

              {section.data.addressOrLink && (
                <p className="text-sm" style={{ color: palette.muted }}>
                  {section.data.addressOrLink}
                </p>
              )}

              {section.data.notes && (
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: palette.muted }}
                >
                  {section.data.notes}
                </p>
              )}
            </div>

            {section.data.mapUrl && (
              <a
                href={section.data.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-85 sm:self-center"
                style={{
                  borderColor: palette.primaryBorder,
                  backgroundColor: palette.primaryTint,
                  color: palette.primary,
                }}
              >
                <MapPin className="size-3.5" />
                Open Map / Directions
                <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        </section>
      );

    case "faqs":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          {section.data.items.length === 0 ? (
            <p className="text-sm" style={{ color: palette.muted }}>
              No questions added yet.
            </p>
          ) : (
            <div
              className="rounded-2xl border px-5 py-2"
              style={cardStyle}
            >
              <Accordion>
                {section.data.items.map((faq) => (
                  <AccordionItem
                    key={faq.id}
                    value={faq.id}
                    style={{ borderColor: palette.cardBorder }}
                  >
                    <AccordionTrigger
                      className="py-4 text-sm font-semibold hover:no-underline sm:text-base"
                      style={{ color: palette.text }}
                    >
                      <span className="flex items-center gap-2.5 text-left">
                        <HelpCircle
                          className="size-4 shrink-0"
                          style={{ color: palette.primary }}
                        />
                        {faq.question}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <p
                        className="pl-6.5 text-sm leading-relaxed"
                        style={{ color: palette.muted }}
                      >
                        {faq.answer}
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
        </section>
      );

    case "contact":
      return (
        <section className="space-y-6">
          <SectionHeading
            title={section.title}
            palette={palette}
            template={template}
          />
          <div className="rounded-2xl border p-6" style={cardStyle}>
            <div className="grid gap-4 sm:grid-cols-3">
              {section.data.email && (
                <a
                  href={`mailto:${section.data.email}`}
                  className="flex items-center gap-3 rounded-xl border p-3.5 transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: palette.subtleBg,
                    borderColor: palette.cardBorder,
                  }}
                >
                  <Mail
                    className="size-4 shrink-0"
                    style={{ color: palette.primary }}
                  />
                  <div className="min-w-0">
                    <p
                      className="text-[11px] uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Email
                    </p>
                    <p
                      className="truncate text-sm font-medium"
                      style={{ color: palette.text }}
                    >
                      {section.data.email}
                    </p>
                  </div>
                </a>
              )}

              {section.data.phone && (
                <a
                  href={`tel:${section.data.phone}`}
                  className="flex items-center gap-3 rounded-xl border p-3.5 transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: palette.subtleBg,
                    borderColor: palette.cardBorder,
                  }}
                >
                  <Phone
                    className="size-4 shrink-0"
                    style={{ color: palette.primary }}
                  />
                  <div className="min-w-0">
                    <p
                      className="text-[11px] uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Phone
                    </p>
                    <p
                      className="truncate text-sm font-medium"
                      style={{ color: palette.text }}
                    >
                      {section.data.phone}
                    </p>
                  </div>
                </a>
              )}

              {section.data.websiteUrl && (
                <a
                  href={section.data.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border p-3.5 transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: palette.subtleBg,
                    borderColor: palette.cardBorder,
                  }}
                >
                  <Globe
                    className="size-4 shrink-0"
                    style={{ color: palette.primary }}
                  />
                  <div className="min-w-0">
                    <p
                      className="text-[11px] uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Website
                    </p>
                    <p
                      className="truncate text-sm font-medium"
                      style={{ color: palette.primary }}
                    >
                      {section.data.websiteUrl}
                    </p>
                  </div>
                </a>
              )}
            </div>

            {section.data.note && (
              <p
                className="mt-4 text-sm leading-relaxed"
                style={{ color: palette.muted }}
              >
                {section.data.note}
              </p>
            )}
          </div>
        </section>
      );
  }
}

export function EventLandingPageRenderer({
  event,
  config,
  formFields,
  availability = null,
  isPreview = false,
  onCtaClick,
  onRegisterSubmit,
  registrationSlot,
}: EventLandingPageRendererProps) {
  const resolvedFormFields = formFields ?? createDefaultFormFields();
  const isDark = getLuminance(config.theme.backgroundColor) < 145;
  const palette: SurfacePalette = {
    isDark,
    text: isDark ? "#fafafa" : "#09090b",
    muted: isDark ? "#a1a1aa" : "#52525b",
    cardBg: isDark ? "rgba(255, 255, 255, 0.04)" : "#ffffff",
    cardBorder: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(9, 9, 11, 0.1)",
    subtleBg: isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(9, 9, 11, 0.025)",
    primary: config.theme.primaryColor,
    primaryText: getContrastText(config.theme.primaryColor),
    primaryTint: `${config.theme.primaryColor}1a`,
    primaryBorder: `${config.theme.primaryColor}40`,
  };

  const template = config.template;
  const isClassic = template === "classic";
  const isMinimal = template === "minimal";
  const isCancelled = event.status === "CANCELLED";
  const fontClass = getFontClass(config.theme.fontFamily);
  const bannerImage = config.hero.bannerUrl || event.bannerUrl;
  const enabledSections = config.sections.filter((s) => s.enabled);
  const videoEmbed = getVideoEmbedInfo(event.promoVideoUrl);
  const galleryUrls = event.galleryUrls ?? [];

  function handlePrimaryCta() {
    if (isCancelled) return;
    if (onCtaClick) {
      onCtaClick();
      return;
    }
    const target = document.getElementById("register");
    target?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div
      className={cn("min-h-full w-full transition-colors", fontClass)}
      style={{
        backgroundColor: config.theme.backgroundColor,
        color: palette.text,
      }}
    >
      {isCancelled && (
        <div
          role="alert"
          className="border-b border-red-500/30 bg-red-600 px-4 py-3 text-center text-white"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-2 text-sm font-semibold">
            <Ban className="size-4 shrink-0" />
            <span>This event has been cancelled</span>
            <span className="font-normal text-white/90">
              — New registrations are no longer being accepted.
            </span>
          </div>
        </div>
      )}

      {/* Hero Section */}
      {isMinimal ? (
        <header
          className="border-b px-5 py-12 sm:px-8 sm:py-16"
          style={{ borderColor: palette.cardBorder }}
        >
          <div className="mx-auto max-w-4xl space-y-6 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {event.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.logoUrl}
                  alt={`${event.organizerName} logo`}
                  className="size-8 rounded-full border object-cover"
                  style={{ borderColor: palette.cardBorder }}
                />
              )}
              <span
                className="rounded-full border px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{
                  borderColor: palette.primaryBorder,
                  color: palette.primary,
                }}
              >
                {event.category}
              </span>
              <span className="text-xs font-medium" style={{ color: palette.muted }}>
                · {event.organizerName}
              </span>
            </div>

            <h1
              className="text-3xl font-semibold tracking-tight sm:text-5xl"
              style={{ color: palette.text }}
            >
              {config.hero.heading || event.name}
            </h1>

            {config.hero.subheading && (
              <p
                className="mx-auto max-w-2xl text-base leading-relaxed sm:text-lg"
                style={{ color: palette.muted }}
              >
                {config.hero.subheading}
              </p>
            )}

            <div
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium sm:text-sm"
              style={{ color: palette.muted }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-4" style={{ color: palette.primary }} />
                <time dateTime={event.startTime} suppressHydrationWarning>
                  {formatHeroDate(event.startTime)}
                </time>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" style={{ color: palette.primary }} />
                <time dateTime={event.startTime} suppressHydrationWarning>
                  {formatHeroTimeRange(event.startTime, event.endTime)}
                </time>
              </span>
              <span className="inline-flex items-center gap-1.5">
                {event.isOnline ? (
                  <Globe className="size-4" style={{ color: palette.primary }} />
                ) : (
                  <MapPin className="size-4" style={{ color: palette.primary }} />
                )}
                {event.isOnline ? "Online Event" : event.venue}
              </span>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handlePrimaryCta}
                disabled={isCancelled}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold transition-transform",
                  isCancelled
                    ? "cursor-not-allowed opacity-60"
                    : "hover:opacity-90 active:scale-[0.99]"
                )}
                style={{
                  backgroundColor: palette.primary,
                  color: palette.primaryText,
                }}
              >
                {isCancelled
                  ? "Event Cancelled"
                  : config.hero.ctaText || "Register Now"}
                {!isCancelled && <ArrowRight className="size-4" />}
              </button>
            </div>

            {bannerImage && (
              <div
                className="mt-6 overflow-hidden rounded-2xl border"
                style={{ borderColor: palette.cardBorder }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerImage}
                  alt={`${config.hero.heading || event.name} banner`}
                  className="aspect-[21/9] w-full object-cover"
                />
              </div>
            )}
          </div>
        </header>
      ) : isClassic ? (
        <header
          className="border-b px-5 py-10 sm:px-8 sm:py-14"
          style={{ borderColor: palette.cardBorder }}
        >
          <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                {event.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={event.logoUrl}
                    alt={`${event.organizerName} logo`}
                    className="size-8 rounded-lg border object-cover"
                    style={{ borderColor: palette.cardBorder }}
                  />
                )}
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: palette.primaryTint,
                    color: palette.primary,
                  }}
                >
                  {event.category}
                </span>
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium"
                  style={{ color: palette.muted }}
                >
                  <User className="size-3.5" />
                  {event.organizerName}
                </span>
              </div>

              <h1
                className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl"
                style={{ color: palette.text }}
              >
                {config.hero.heading || event.name}
              </h1>

              {config.hero.subheading && (
                <p
                  className="text-base leading-relaxed sm:text-lg"
                  style={{ color: palette.muted }}
                >
                  {config.hero.subheading}
                </p>
              )}

              <div
                className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium sm:text-sm"
                style={{ color: palette.muted }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calendar
                    className="size-4"
                    style={{ color: palette.primary }}
                  />
                  <time dateTime={event.startTime} suppressHydrationWarning>
                    {formatHeroDate(event.startTime)}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock
                    className="size-4"
                    style={{ color: palette.primary }}
                  />
                  <time dateTime={event.startTime} suppressHydrationWarning>
                    {formatHeroTimeRange(event.startTime, event.endTime)}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {event.isOnline ? (
                    <Globe
                      className="size-4"
                      style={{ color: palette.primary }}
                    />
                  ) : (
                    <MapPin
                      className="size-4"
                      style={{ color: palette.primary }}
                    />
                  )}
                  {event.isOnline ? "Online Event" : event.venue}
                </span>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  disabled={isCancelled}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold shadow-sm transition-transform",
                    isCancelled
                      ? "cursor-not-allowed opacity-60"
                      : "hover:opacity-95 active:scale-[0.99]"
                  )}
                  style={{
                    backgroundColor: palette.primary,
                    color: palette.primaryText,
                  }}
                >
                  {isCancelled
                    ? "Event Cancelled"
                    : config.hero.ctaText || "Register Now"}
                  {!isCancelled && <ArrowRight className="size-4" />}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="overflow-hidden rounded-2xl border shadow-sm"
                style={{
                  borderColor: palette.cardBorder,
                  backgroundColor: palette.cardBg,
                }}
              >
                {bannerImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bannerImage}
                    alt={`${config.hero.heading || event.name} banner`}
                    className="aspect-[16/10] w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 p-6 text-center"
                    style={{
                      background: `linear-gradient(135deg, ${palette.primary}22, ${palette.primary}08)`,
                    }}
                  >
                    <Sparkles
                      className="size-8"
                      style={{ color: palette.primary }}
                    />
                    <span
                      className="text-sm font-semibold"
                      style={{ color: palette.text }}
                    >
                      {event.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      ) : (
        <header className="relative overflow-hidden bg-zinc-950 text-white">
          {bannerImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerImage}
                alt={`${config.hero.heading || event.name} hero`}
                className="absolute inset-0 size-full object-cover opacity-45"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, rgba(9,9,11,0.55) 0%, rgba(9,9,11,0.88) 100%)`,
                }}
              />
            </>
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at top right, ${palette.primary}66, transparent 55%), linear-gradient(135deg, #09090b 0%, #18181b 100%)`,
              }}
            />
          )}

          <div className="relative mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {event.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={event.logoUrl}
                    alt={`${event.organizerName} logo`}
                    className="size-10 rounded-xl border border-white/20 bg-white/10 object-cover"
                  />
                )}
                <div>
                  <p className="text-xs font-medium text-white/75">
                    Presented by
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {event.organizerName}
                  </p>
                </div>
              </div>

              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: palette.primary,
                  color: palette.primaryText,
                }}
              >
                {event.category}
              </span>
            </div>

            <div className="max-w-3xl space-y-5">
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {config.hero.heading || event.name}
              </h1>

              {config.hero.subheading && (
                <p className="text-base leading-relaxed text-white/80 sm:text-xl">
                  {config.hero.subheading}
                </p>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1 text-xs font-medium text-white/90 sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-xs">
                  <Calendar className="size-3.5" />
                  <time dateTime={event.startTime} suppressHydrationWarning>
                    {formatHeroDate(event.startTime)}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-xs">
                  <Clock className="size-3.5" />
                  <time dateTime={event.startTime} suppressHydrationWarning>
                    {formatHeroTimeRange(event.startTime, event.endTime)}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-xs">
                  {event.isOnline ? (
                    <Globe className="size-3.5" />
                  ) : (
                    <MapPin className="size-3.5" />
                  )}
                  {event.isOnline ? "Online Event" : event.venue}
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  disabled={isCancelled}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-lg transition-transform",
                    isCancelled
                      ? "cursor-not-allowed opacity-60"
                      : "hover:opacity-95 active:scale-[0.99]"
                  )}
                  style={{
                    backgroundColor: palette.primary,
                    color: palette.primaryText,
                  }}
                >
                  {isCancelled
                    ? "Event Cancelled"
                    : config.hero.ctaText || "Register Now"}
                  {!isCancelled && <ArrowRight className="size-4" />}
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Ordered Page Sections */}
      <main className="mx-auto max-w-5xl space-y-12 px-5 py-12 sm:px-8 sm:py-16">
        {enabledSections.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-10 text-center"
            style={{
              borderColor: palette.cardBorder,
              color: palette.muted,
            }}
          >
            <p className="text-sm font-medium">
              {isPreview
                ? "No sections enabled yet. Add or enable sections in the editor to build your page."
                : "Event details will be published soon."}
            </p>
          </div>
        ) : (
          enabledSections.map((section) => (
            <RenderSection
              key={section.id}
              section={section}
              event={event}
              palette={palette}
              template={template}
            />
          ))
        )}

        {/* Promotional Video & Gallery Showcase (Module 3 Bonus) */}
        {videoEmbed && (
          <section className="space-y-6">
            <SectionHeading
              title="Promotional Video"
              palette={palette}
              template={template}
            />
            {videoEmbed.type === "iframe" ? (
              <div
                className="overflow-hidden rounded-2xl border shadow-xs"
                style={{
                  borderColor: palette.cardBorder,
                  backgroundColor: palette.cardBg,
                }}
              >
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={videoEmbed.embedUrl}
                    title={`${event.name} promotional video`}
                    className="size-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            ) : (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-5"
                style={{
                  borderColor: palette.cardBorder,
                  backgroundColor: palette.cardBg,
                }}
              >
                <div className="flex items-center gap-3">
                  <PlayCircle
                    className="size-6 shrink-0"
                    style={{ color: palette.primary }}
                  />
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: palette.text }}
                    >
                      Watch Event Promo Video
                    </p>
                    <p
                      className="max-w-md truncate text-xs"
                      style={{ color: palette.muted }}
                    >
                      {videoEmbed.sourceUrl}
                    </p>
                  </div>
                </div>
                <a
                  href={videoEmbed.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: palette.primary,
                    color: palette.primaryText,
                  }}
                >
                  Open Video
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            )}
          </section>
        )}

        {galleryUrls.length > 0 && (
          <section className="space-y-6">
            <SectionHeading
              title="Event Gallery"
              palette={palette}
              template={template}
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {galleryUrls.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border shadow-xs"
                  style={{
                    borderColor: palette.cardBorder,
                    backgroundColor: palette.cardBg,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`${event.name} gallery photo ${idx + 1}`}
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="sr-only">
                    <ImageIcon className="size-4" />
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Registration Section (#register) */}
        <section id="register" className="pt-2">
          {registrationSlot ? (
            registrationSlot
          ) : (
            <div
              className="rounded-2xl border p-6 sm:p-8"
              style={{
                backgroundColor: palette.cardBg,
                borderColor: palette.cardBorder,
              }}
            >
              <div className="mb-6 space-y-1.5">
                <div
                  className="h-1 w-10 rounded-full"
                  style={{ backgroundColor: palette.primary }}
                />
                <h2
                  className="text-2xl font-bold tracking-tight"
                  style={{ color: palette.text }}
                >
                  {`Register for ${event.name}`}
                </h2>
                <p className="text-sm" style={{ color: palette.muted }}>
                  {isPreview
                    ? "Live preview of your event registration form. Submit to test client-side validation."
                    : "Complete the form below to reserve your free spot."}
                </p>
              </div>

              <DynamicRegistrationForm
                eventSlug={event.slug}
                fields={resolvedFormFields}
                availability={availability}
                onSubmit={onRegisterSubmit}
                isPreview={isPreview}
                submitLabel={config.hero.ctaText || "Register Now"}
                primaryColor={palette.primary}
                primaryTextColor={palette.primaryText}
                isDarkSurface={palette.isDark}
              />
            </div>
          )}
        </section>
      </main>

      <footer
        className="border-t px-5 py-8 text-center text-xs"
        style={{
          borderColor: palette.cardBorder,
          color: palette.muted,
        }}
      >
        {event.name} · Organized by {event.organizerName}
      </footer>
    </div>
  );
}
