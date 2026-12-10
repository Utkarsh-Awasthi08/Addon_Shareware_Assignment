"use client";

import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Percent,
  Ticket,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "cn";
import type { EventParticipantsStats } from "@/types/event-management";
import type { RegistrationClosedReason } from "@/types/tickets";

interface EventAnalyticsSectionProps {
  eventId: string;
  eventStatus: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  stats: EventParticipantsStats;
}

function getRegistrationHealthLabel(
  eventStatus: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED",
  isOpen: boolean,
  closedReason: RegistrationClosedReason | null
): { label: string; badgeClass: string } {
  if (eventStatus === "CANCELLED" || closedReason === "EVENT_CANCELLED") {
    return {
      label: "Cancelled",
      badgeClass:
        "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-400",
    };
  }
  if (eventStatus === "DRAFT") {
    return {
      label: "Draft",
      badgeClass: "border-border bg-secondary text-secondary-foreground",
    };
  }
  if (isOpen) {
    return {
      label: "Open",
      badgeClass:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    };
  }
  if (closedReason === "EVENT_FULL" || closedReason === "ALL_CATEGORIES_FULL") {
    return {
      label: "At Capacity",
      badgeClass:
        "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    };
  }
  if (closedReason === "NOT_STARTED") {
    return {
      label: "Scheduled",
      badgeClass:
        "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
    };
  }
  return {
    label: "Closed",
    badgeClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  };
}

function formatShortChartDate(dayIso: string): string {
  const [year, month, day] = dayIso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function EventAnalyticsSection({
  eventId,
  eventStatus,
  stats,
}: EventAnalyticsSectionProps) {
  const health = getRegistrationHealthLabel(
    eventStatus,
    stats.isRegistrationOpen,
    stats.closedReason
  );

  const maxDailyCount = stats.registrationsOverTime.reduce(
    (max, item) => (item.count > max ? item.count : max),
    1
  );

  return (
    <section aria-label="Event Analytics" className="space-y-4">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              Total Registrations
            </CardDescription>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users className="size-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-3xl font-bold tracking-tight tabular-nums">
              {stats.totalRegistrations.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.registrationsPerCategory.length > 0
                ? `Across ${stats.registrationsPerCategory.length} ticket ${stats.registrationsPerCategory.length === 1 ? "category" : "categories"}`
                : "Total confirmed attendees"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              Seats Remaining
            </CardDescription>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Ticket className="size-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-3xl font-bold tracking-tight tabular-nums">
              {stats.totalRemainingSeats === null
                ? "Unlimited"
                : stats.totalRemainingSeats.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.effectiveCapacity === null
                ? "No event capacity cap set"
                : `Out of ${stats.effectiveCapacity.toLocaleString()} total seats`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              Capacity &amp; Registration Status
            </CardDescription>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {stats.capacityFillPercent !== null ? (
                <Percent className="size-4" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-3xl font-bold tracking-tight tabular-nums">
                {stats.capacityFillPercent === null
                  ? "Open"
                  : `${stats.capacityFillPercent}%`}
              </p>
              <Badge
                variant="outline"
                className={cn("font-semibold", health.badgeClass)}
              >
                {health.label}
              </Badge>
            </div>
            {stats.capacityFillPercent !== null ? (
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${stats.capacityFillPercent}%` }}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Add seat limits in Ticket Categories to track capacity %.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown + Registrations Over Time */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
            <div>
              <CardTitle className="text-base">
                Registrations per Ticket Category
              </CardTitle>
              <CardDescription>
                Seat allocation and remaining spots by pass tier.
              </CardDescription>
            </div>
            <Link
              href={`/dashboard/events/${eventId}/tickets`}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent className="pt-5">
            {stats.registrationsPerCategory.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center">
                <Ticket className="mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  No ticket categories configured
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Create free passes (e.g., General, Student Pass, VIP) to track
                  seats per group.
                </p>
                <Link
                  href={`/dashboard/events/${eventId}/tickets`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-3"
                  )}
                >
                  Configure Ticket Categories
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {stats.registrationsPerCategory.map((cat) => (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-foreground">
                        {cat.name}
                      </span>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold tabular-nums text-foreground">
                          {cat.registeredCount} / {cat.quantity}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[11px]",
                            cat.remainingSeats === 0
                              ? "border-destructive/30 bg-destructive/10 text-destructive"
                              : ""
                          )}
                        >
                          {cat.remainingSeats === 0
                            ? "Sold Out"
                            : `${cat.remainingSeats} left`}
                        </Badge>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          cat.remainingSeats === 0
                            ? "bg-amber-500"
                            : "bg-primary"
                        )}
                        style={{ width: `${cat.fillPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b pb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="size-4 text-primary" />
              <CardTitle className="text-base">
                Registrations Over Time
              </CardTitle>
            </div>
            <CardDescription>
              Daily attendee sign-ups for this event.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {stats.registrationsOverTime.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center">
                <BarChart3 className="mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  No registration activity yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Daily sign-up counts will appear here once participants start
                  registering.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="flex min-w-full items-end gap-2.5 pt-4">
                  {stats.registrationsOverTime.slice(-14).map((point) => {
                    const heightPct = Math.max(
                      10,
                      Math.round((point.count / maxDailyCount) * 100)
                    );
                    return (
                      <div
                        key={point.date}
                        className="flex min-w-[2.75rem] flex-1 flex-col items-center gap-1.5"
                        title={`${point.date}: ${point.count} ${point.count === 1 ? "registration" : "registrations"}`}
                      >
                        <span className="text-[11px] font-semibold tabular-nums text-foreground">
                          {point.count}
                        </span>
                        <div className="flex h-28 w-full max-w-9 items-end justify-center rounded-md bg-muted/40 p-1">
                          <div
                            className="w-full rounded-sm bg-primary transition-all"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="whitespace-nowrap text-[10px] text-muted-foreground">
                          {formatShortChartDate(point.date)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
