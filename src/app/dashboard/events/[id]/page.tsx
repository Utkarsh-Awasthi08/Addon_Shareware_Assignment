import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ClipboardList,
  ExternalLink,
  Globe,
  LayoutTemplate,
  Link2,
  Mail,
  MapPin,
  Phone,
  Ticket,
  User,
  Users,
  Video,
} from "lucide-react";
import { PublishingPanel } from "@/components/events/PublishingPanel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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
import { getEventWithOwnershipCheck } from "@/lib/events";
import { cn } from "cn";

export const metadata: Metadata = {
  title: "Event Workspace",
  description: "View your event details and manage event modules.",
};

const UPCOMING_WORKSPACE_MODULES = [
  {
    title: "Participants & Management",
    moduleLabel: "Modules 7–9",
    description:
      "Publish your live link, inspect attendee submissions, filter registrations, and export CSVs.",
    icon: Users,
  },
];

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

  return (
    <div className="space-y-6">
      {/* Header Navigation & Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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
            <Badge variant="secondary">{event.status}</Badge>
            <Badge variant="outline">{event.category}</Badge>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link2 className="size-3.5 shrink-0" />
            <span className="font-mono">{`/event/${event.slug}`}</span>
            <span>
              {event.status === "PUBLISHED"
                ? "· Live & accepting registrations"
                : event.status === "CLOSED"
                  ? "· Public page visible (registrations closed)"
                  : "· Draft (hidden from public)"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <Link
            href="/dashboard/events/new"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Create Another Event
          </Link>
          <Link
            href={`/dashboard/events/${event.id}/tickets`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5"
            )}
          >
            <Ticket className="size-4" />
            Tickets &amp; Capacity
          </Link>
          <Link
            href={`/dashboard/events/${event.id}/form-builder`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5"
            )}
          >
            <ClipboardList className="size-4" />
            Form Builder
          </Link>
          <Link
            href={`/dashboard/events/${event.id}/builder`}
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            <LayoutTemplate className="size-4" />
            Open Landing Page Builder
          </Link>
        </div>
      </div>

      {/* Publishing & Public Link Control Panel */}
      <PublishingPanel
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

            <Separator />

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Registrations</span>
              <span className="font-semibold tabular-nums">
                {event._count.registrations}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Modules Workspace Placeholders */}
      <Card>
        <CardHeader className="border-b pb-4">
          <CardTitle>Event Configuration Workspace</CardTitle>
          <CardDescription>
            Next steps to customize and launch your event page.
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

          {UPCOMING_WORKSPACE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="flex items-start gap-3 rounded-xl border border-dashed bg-muted/20 p-4"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {mod.title}
                    </h3>
                    <Badge variant="outline" className="text-[11px]">
                      {mod.moduleLabel}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {mod.description}
                  </p>
                </div>
              </div>
            );
          })}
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
          <Skeleton className="h-52 w-full rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-60 rounded-xl lg:col-span-2" />
            <Skeleton className="h-60 rounded-xl" />
          </div>
        </div>
      }
    >
      <EventWorkspaceContent params={params} />
    </Suspense>
  );
}
