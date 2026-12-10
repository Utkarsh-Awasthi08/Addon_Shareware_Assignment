import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ClipboardList,
  Clock,
  ExternalLink,
  Globe,
  LayoutTemplate,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  Ticket,
  User,
  Video,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EventAnalyticsSection } from "@/components/events/EventAnalyticsSection";
import { EventLifecycleActions } from "@/components/events/EventLifecycleActions";
import { ParticipantsManager } from "@/components/events/ParticipantsManager";
import { PublishingPanel } from "@/components/events/PublishingPanel";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";
import { getEventStatsAndParticipants } from "@/lib/event-management";
import { getEventWithOwnershipCheck } from "@/lib/events";
import { cn } from "cn";

export const metadata: Metadata = {
  title: "Event Management Dashboard",
  description:
    "Manage event publishing, analytics, participants, CSV exports, and configuration.",
};

type EventStatusValue = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

const STATUS_META: Record<
  EventStatusValue,
  { label: string; subtitle: string; badgeClass: string }
> = {
  PUBLISHED: {
    label: "Published",
    subtitle: "Live & accepting registrations",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  CLOSED: {
    label: "Closed",
    subtitle: "Public page visible (registrations closed)",
    badgeClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  CANCELLED: {
    label: "Cancelled",
    subtitle: "Cancelled (registrations disabled)",
    badgeClass:
      "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-400",
  },
  DRAFT: {
    label: "Draft",
    subtitle: "Draft (hidden from public)",
    badgeClass: "border-border bg-secondary text-secondary-foreground",
  },
};

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatTimeRange(start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

async function EventWorkspaceContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, org] = await Promise.all([params, requireAuthenticatedOrg()]);
  const result = await getEventWithOwnershipCheck(id, org.id);

  if (result.status !== "ok" || !result.event) {
    notFound();
  }

  const event = result.event;
  const participantsData = await getEventStatsAndParticipants(event, {});
  const statusMeta = STATUS_META[event.status];

  return (
    <div className="space-y-6">
      {/* Top Header & Event Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Dashboard
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              {event.name}
            </h2>
            <Badge
              variant="outline"
              className={cn("font-semibold", statusMeta.badgeClass)}
            >
              {statusMeta.label}
            </Badge>
            {event.isTakenDown && (
              <Badge
                variant="outline"
                className="border-destructive/30 bg-destructive/10 font-semibold text-destructive"
              >
                Taken Down by Admin
              </Badge>
            )}
            <Badge variant="outline">{event.category}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5 shrink-0" />
              <time
                dateTime={event.startTime.toISOString()}
                suppressHydrationWarning
              >
                {formatDate(event.startTime)} ·{" "}
                {formatTimeRange(event.startTime, event.endTime)}
              </time>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Link2 className="size-3.5 shrink-0" />
              <span className="font-mono">{`/event/${event.slug}`}</span>
              <span>· {statusMeta.subtitle}</span>
            </span>
          </div>
        </div>

        <EventLifecycleActions
          eventId={event.id}
          eventName={event.name}
          status={event.status}
          registrationsCount={event._count.registrations}
        />
      </div>

      {event.isTakenDown && (
        <Alert variant="destructive">
          <ShieldAlert className="size-4" />
          <AlertTitle>
            Event Taken Down by Platform Administrator
          </AlertTitle>
          <AlertDescription>
            Public access and new registrations are currently disabled for this
            event.
            {event.takedownReason ? ` Reason: ${event.takedownReason}` : ""}
          </AlertDescription>
        </Alert>
      )}

      {/* Per-Event Analytics & Category Breakdown */}
      <EventAnalyticsSection
        eventId={event.id}
        eventStatus={event.status}
        stats={participantsData.stats}
      />

      {/* Participant Management, Filters & CSV Export */}
      <ParticipantsManager
        eventId={event.id}
        eventSlug={event.slug}
        categories={event.ticketCategories.map((cat) => ({
          id: cat.id,
          name: cat.name,
        }))}
        initialData={participantsData}
      />

      {/* Publishing & Public Link Control Panel */}
      <PublishingPanel
        key={`${event.status}:${event.slug}`}
        eventId={event.id}
        initialStatus={event.status}
        initialSlug={event.slug}
        fallbackOrigin={
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
        }
      />

      {/* Banner & Logo Visual Header */}
      {(event.bannerUrl || event.logoUrl) && (
        <Card className="overflow-hidden p-0">
          {event.bannerUrl && (
            <div className="relative aspect-[16/5] w-full overflow-hidden bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.bannerUrl}
                alt={`${event.name} banner`}
                className="size-full object-cover"
              />
            </div>
          )}
          {event.logoUrl && (
            <div className="flex items-center gap-4 px-5 py-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.logoUrl}
                alt={`${event.name} logo`}
                className="size-16 rounded-xl border bg-background object-cover shadow-xs"
              />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {event.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  Event emblem &amp; branding uploaded
                </p>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Event Details Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b pb-4">
            <CardTitle>Event Overview</CardTitle>
            <CardDescription>
              Saved details for this event workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Description
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {event.description}
              </p>
            </div>

            {event.promoVideoUrl && (
              <>
                <Separator />
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Promotional Video
                  </p>
                  <a
                    href={event.promoVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline underline-offset-4 hover:opacity-85"
                  >
                    <Video className="size-4" />
                    {event.promoVideoUrl}
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              </>
            )}

            {event.galleryUrls.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Event Gallery ({event.galleryUrls.length})
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {event.galleryUrls.map((url, idx) => (
                      <div
                        key={url}
                        className="aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`${event.name} gallery ${idx + 1}`}
                          className="size-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="border-b pb-4">
            <CardTitle>Schedule &amp; Contact</CardTitle>
            <CardDescription>
              Date, location, and organizer point of contact.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5 text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium text-foreground">
                  <time
                    dateTime={event.startTime.toISOString()}
                    suppressHydrationWarning
                  >
                    {formatDate(event.startTime)}
                  </time>
                </p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3" />
                  <time
                    dateTime={event.startTime.toISOString()}
                    suppressHydrationWarning
                  >
                    {formatTimeRange(event.startTime, event.endTime)}
                  </time>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              {event.isOnline ? (
                <Globe className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              ) : (
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <p className="font-medium text-foreground">
                  {event.isOnline ? "Online Event" : "In-Person Venue"}
                </p>
                <p className="break-words text-xs text-muted-foreground">
                  {event.venue}
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <p className="flex items-center gap-2 text-xs text-foreground">
                <User className="size-3.5 text-muted-foreground" />
                <span className="font-medium">{event.organizerName}</span>
              </p>
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Mail className="size-3.5" />
                <span className="truncate">{event.contactEmail}</span>
              </p>
              {event.contactPhone && (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Phone className="size-3.5" />
                  <span>{event.contactPhone}</span>
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Configuration Shortcuts */}
      <Card>
        <CardHeader className="border-b pb-4">
          <CardTitle>Event Configuration Workspace</CardTitle>
          <CardDescription>
            Customize event details, landing page, dynamic registration form,
            and free ticket capacities.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Link
            href={`/dashboard/events/${event.id}/builder`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.03] p-4 transition-colors hover:border-primary/50 hover:bg-primary/[0.06]"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <LayoutTemplate className="size-4" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Landing Page Builder
                  </h3>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[11px]",
                      event.landingPageConfig
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : ""
                    )}
                  >
                    {event.landingPageConfig ? "Customized" : "Ready"}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Customize hero banner, templates, colors, fonts, and all 7
                  page sections with live preview.
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={`/dashboard/events/${event.id}/form-builder`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.03] p-4 transition-colors hover:border-primary/50 hover:bg-primary/[0.06]"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ClipboardList className="size-4" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Dynamic Registration Form
                  </h3>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[11px]",
                      Array.isArray(event.formFields)
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : ""
                    )}
                  >
                    {Array.isArray(event.formFields)
                      ? `Customized (${event.formFields.length})`
                      : "Default (3)"}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Add custom fields, presets, dropdown/radio/checkbox options,
                  and live validation rules.
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={`/dashboard/events/${event.id}/tickets`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.03] p-4 transition-colors hover:border-primary/50 hover:bg-primary/[0.06]"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Ticket className="size-4" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Ticket Categories &amp; Capacity
                  </h3>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[11px]",
                      event.ticketCategories.length > 0 ||
                        event.maxRegistrations !== null
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : ""
                    )}
                  >
                    {event.ticketCategories.length > 0
                      ? `${event.ticketCategories.length} ${event.ticketCategories.length === 1 ? "tier" : "tiers"}`
                      : event.maxRegistrations !== null
                        ? `Cap: ${event.maxRegistrations}`
                        : "Unlimited"}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Set free ticket tiers, per-category quotas, maximum event
                  capacity, and registration dates.
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={`/dashboard/events/${event.id}/edit`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.03] p-4 transition-colors hover:border-primary/50 hover:bg-primary/[0.06]"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Pencil className="size-4" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Edit Event Details
                  </h3>
                  <Badge variant="outline" className="text-[11px]">
                    Basic Info
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Update event name, description, schedule, venue or meeting
                  link, contact info, and media uploads.
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function EventWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-20 w-80 rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
      }
    >
      <EventWorkspaceContent params={params} />
    </Suspense>
  );
}
