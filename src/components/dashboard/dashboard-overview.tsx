"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Clock,
  Globe,
  History,
  MapPin,
  Plus,
  Radio,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "cn";
import type {
  DashboardData,
  DashboardEventItem,
  EventStatusValue,
} from "@/types/dashboard";

interface DashboardOverviewProps {
  orgName: string;
  initialData: DashboardData;
}

const STATUS_BADGE_MAP: Record<
  EventStatusValue,
  { label: string; className: string }
> = {
  PUBLISHED: {
    label: "Published",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  DRAFT: {
    label: "Draft",
    className: "border-border bg-secondary text-secondary-foreground",
  },
  CLOSED: {
    label: "Closed",
    className:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  CANCELLED: {
    label: "Cancelled",
    className:
      "border-destructive/25 bg-destructive/10 text-destructive dark:text-red-400",
  },
};

function formatEventSchedule(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  const dateFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (sameDay) {
    return `${dateFmt.format(start)} · ${timeFmt.format(start)} – ${timeFmt.format(end)}`;
  }

  return `${dateFmt.format(start)}, ${timeFmt.format(start)} – ${dateFmt.format(end)}, ${timeFmt.format(end)}`;
}

function formatRegisteredAt(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function EventStatusBadge({ status }: { status: EventStatusValue }) {
  const config = STATUS_BADGE_MAP[status];
  return (
    <Badge variant="outline" className={cn("font-medium", config.className)}>
      {config.label}
    </Badge>
  );
}

function EventRowList({
  events,
  emptyTitle,
  emptyDescription,
  showCreateCta,
}: {
  events: DashboardEventItem[];
  emptyTitle: string;
  emptyDescription: string;
  showCreateCta?: boolean;
}) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Calendar className="size-5" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">{emptyTitle}</h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {emptyDescription}
        </p>
        {showCreateCta && (
          <Link
            href="/dashboard/events/new"
            className={cn(buttonVariants({ size: "sm" }), "mt-4 gap-1.5")}
          >
            <Plus className="size-3.5" />
            Create New Event
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="divide-y rounded-xl border bg-background">
      {events.map((event) => (
        <Link
          key={event.id}
          href={`/dashboard/events/${event.id}`}
          className="flex flex-col gap-3 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {event.name}
              </h3>
              <EventStatusBadge status={event.status} />
              {event.isTakenDown && (
                <Badge
                  variant="outline"
                  className="border-destructive/30 bg-destructive/10 font-medium text-destructive"
                >
                  Taken Down by Admin
                </Badge>
              )}
              <Badge variant="outline" className="text-[11px] font-normal">
                {event.category}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 shrink-0" />
                <time dateTime={event.startTime} suppressHydrationWarning>
                  {formatEventSchedule(event.startTime, event.endTime)}
                </time>
              </span>

              <span className="inline-flex items-center gap-1.5">
                {event.isOnline ? (
                  <>
                    <Globe className="size-3.5 shrink-0" />
                    Online Event
                  </>
                ) : (
                  <>
                    <MapPin className="size-3.5 shrink-0" />
                    <span className="truncate">
                      {event.venue || "Venue TBD"}
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
            <div className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground">
              <Users className="size-3.5 text-muted-foreground" />
              <span className="tabular-nums">{event.registrationCount}</span>
              <span className="text-muted-foreground">
                {event.registrationCount === 1
                  ? "registration"
                  : "registrations"}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

function DashboardContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl sm:col-span-2 lg:col-span-1" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export function DashboardOverview({
  orgName,
  initialData,
}: DashboardOverviewProps) {
  const [data, setData] = useState<DashboardData>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRefresh() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setError(null);

    try {
      const response = await fetch("/api/dashboard", {
        cache: "no-store",
      });
      const payload = (await response.json()) as Partial<DashboardData> & {
        error?: string;
      };

      if (!response.ok) {
        setError(payload.error ?? "Unable to refresh dashboard data.");
        return;
      }

      if (
        payload.stats &&
        payload.upcomingEvents &&
        payload.pastEvents &&
        payload.recentRegistrations
      ) {
        setData({
          stats: payload.stats,
          upcomingEvents: payload.upcomingEvents,
          pastEvents: payload.pastEvents,
          recentRegistrations: payload.recentRegistrations,
        });
      }
    } catch {
      setError("Network error while refreshing dashboard data.");
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col gap-4 rounded-xl border bg-background p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Welcome back, {orgName}
          </h2>
          <p className="text-sm text-muted-foreground">
            Monitor your events, active launches, and latest attendee
            registrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
            />
            Refresh
          </Button>
          <Link
            href="/dashboard/events/new"
            className={cn(buttonVariants({ size: "default" }), "gap-1.5")}
          >
            <CalendarPlus className="size-4" />
            Create New Event
          </Link>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Could not refresh dashboard</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleRefresh}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isRefreshing ? (
        <DashboardContentSkeleton />
      ) : (
        <>
          {/* KPI Stat Cards */}
          <section
            aria-label="Organization metrics"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Events Created
                </CardDescription>
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Calendar className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {data.stats.totalEvents}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  All events created by your organization
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Active Events
                </CardDescription>
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Radio className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {data.stats.activeEvents}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Published upcoming events live for visitors
                </p>
              </CardContent>
            </Card>

            <Card className="sm:col-span-2 lg:col-span-1">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Registrations
                </CardDescription>
                <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                  <Users className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {data.stats.totalRegistrations}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Total participants across all events
                </p>
              </CardContent>
            </Card>
          </section>

          {/* Events Section (Upcoming & Past Tabs) */}
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle>Events</CardTitle>
              <CardDescription>
                Switch between upcoming scheduled events and past events.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-5">
              <Tabs defaultValue="upcoming" className="w-full space-y-4">
                <TabsList>
                  <TabsTrigger value="upcoming" className="gap-2 px-3">
                    <CalendarClock className="size-3.5" />
                    Upcoming Events
                    <Badge
                      variant="secondary"
                      className="h-5 px-1.5 text-[11px] tabular-nums"
                    >
                      {data.upcomingEvents.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="past" className="gap-2 px-3">
                    <History className="size-3.5" />
                    Past Events
                    <Badge
                      variant="secondary"
                      className="h-5 px-1.5 text-[11px] tabular-nums"
                    >
                      {data.pastEvents.length}
                    </Badge>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="upcoming">
                  <EventRowList
                    events={data.upcomingEvents}
                    emptyTitle="No upcoming events scheduled"
                    emptyDescription="Create your first event to build a custom landing page, configure ticket tiers, and start collecting registrations."
                    showCreateCta
                  />
                </TabsContent>

                <TabsContent value="past">
                  <EventRowList
                    events={data.pastEvents}
                    emptyTitle="No past events yet"
                    emptyDescription="Completed events will move here automatically once their scheduled end time passes."
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Recent Registrations Section */}
          <Card>
            <CardHeader className="border-b pb-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Recent Registrations</CardTitle>
                  <CardDescription>
                    Latest participant sign-ups across your organization&apos;s
                    events.
                  </CardDescription>
                </div>
                {data.recentRegistrations.length > 0 && (
                  <Badge variant="outline" className="tabular-nums">
                    Latest {data.recentRegistrations.length}
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              {data.recentRegistrations.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
                  <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Ticket className="size-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    No registrations yet
                  </h3>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                    When participants register on your published event pages,
                    their details will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Participant</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Event</TableHead>
                        <TableHead>Ticket</TableHead>
                        <TableHead className="text-right">Registered</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentRegistrations.map((reg) => (
                        <TableRow key={reg.id}>
                          <TableCell className="font-medium text-foreground">
                            {reg.participantName || "Participant"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {reg.participantEmail || "—"}
                          </TableCell>
                          <TableCell className="font-medium">
                            {reg.event.name}
                          </TableCell>
                          <TableCell>
                            {reg.ticketCategoryName ? (
                              <Badge variant="secondary">
                                {reg.ticketCategoryName}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-xs text-muted-foreground">
                            <time
                              dateTime={reg.createdAt}
                              suppressHydrationWarning
                            >
                              {formatRegisteredAt(reg.createdAt)}
                            </time>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
