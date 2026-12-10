"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";
import type { PublicAdmin } from "@/lib/admin-auth";
import { cn } from "cn";
import type {
  AdminEventItem,
  AdminOrganizationItem,
  AdminOverviewStats,
  AdminPanelData,
} from "@/types/admin";

interface AdminDashboardClientProps {
  admin: PublicAdmin;
  initialData: AdminPanelData;
}

function getOrgInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function recomputeOverview(
  orgs: AdminOrganizationItem[],
  events: AdminEventItem[]
): AdminOverviewStats {
  const totalOrganizations = orgs.length;
  const activeOrganizations = orgs.filter((o) => o.isActive).length;
  const totalEvents = events.length;
  const takenDownEvents = events.filter((e) => e.isTakenDown).length;
  const publishedEvents = events.filter(
    (e) => e.status === "PUBLISHED" && !e.isTakenDown
  ).length;
  const totalRegistrations = events.reduce(
    (sum, e) => sum + e.registrationsCount,
    0
  );

  return {
    totalOrganizations,
    activeOrganizations,
    deactivatedOrganizations: Math.max(
      0,
      totalOrganizations - activeOrganizations
    ),
    totalEvents,
    publishedEvents,
    takenDownEvents,
    totalRegistrations,
  };
}

export function AdminDashboardClient({
  admin,
  initialData,
}: AdminDashboardClientProps) {
  const router = useRouter();

  const [organizations, setOrganizations] = useState<AdminOrganizationItem[]>(
    initialData.organizations
  );
  const [events, setEvents] = useState<AdminEventItem[]>(initialData.events);
  const [overview, setOverview] = useState<AdminOverviewStats>(
    initialData.overview
  );

  const [orgSearch, setOrgSearch] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Organization activation/deactivation modal
  const [orgDialogTarget, setOrgDialogTarget] =
    useState<AdminOrganizationItem | null>(null);
  const [isUpdatingOrgStatus, setIsUpdatingOrgStatus] = useState(false);

  // Event takedown/restore modal
  const [eventDialogTarget, setEventDialogTarget] =
    useState<AdminEventItem | null>(null);
  const [takedownReason, setTakedownReason] = useState("");
  const [isUpdatingTakedown, setIsUpdatingTakedown] = useState(false);

  const filteredOrgs = useMemo(() => {
    const q = orgSearch.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter(
      (org) =>
        org.name.toLowerCase().includes(q) ||
        org.email.toLowerCase().includes(q) ||
        org.phone.toLowerCase().includes(q)
    );
  }, [organizations, orgSearch]);

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.name.toLowerCase().includes(q) ||
        ev.slug.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.organization.name.toLowerCase().includes(q) ||
        ev.organization.email.toLowerCase().includes(q)
    );
  }, [events, eventSearch]);

  async function handleRefreshAll() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshError(null);

    try {
      const [overviewRes, orgsRes, eventsRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/organizations", { cache: "no-store" }),
        fetch("/api/admin/events", { cache: "no-store" }),
      ]);

      if (
        overviewRes.status === 401 ||
        orgsRes.status === 401 ||
        eventsRes.status === 401
      ) {
        router.push("/admin/login");
        return;
      }

      if (!overviewRes.ok || !orgsRes.ok || !eventsRes.ok) {
        setRefreshError("Failed to refresh platform data. Please retry.");
        return;
      }

      const [ovJson, orgsJson, eventsJson] = await Promise.all([
        overviewRes.json() as Promise<{ overview: AdminOverviewStats }>,
        orgsRes.json() as Promise<{ organizations: AdminOrganizationItem[] }>,
        eventsRes.json() as Promise<{ events: AdminEventItem[] }>,
      ]);

      setOverview(ovJson.overview);
      setOrganizations(orgsJson.organizations);
      setEvents(eventsJson.events);
      toast.success("Platform data refreshed");
    } catch {
      setRefreshError("Network error while refreshing platform data.");
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      toast.success("Signed out of Admin Panel");
      router.push("/admin/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out right now.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleConfirmOrgStatus() {
    if (!orgDialogTarget || isUpdatingOrgStatus) return;
    const nextIsActive = !orgDialogTarget.isActive;
    setIsUpdatingOrgStatus(true);

    try {
      const response = await fetch(
        `/api/admin/organizations/${orgDialogTarget.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: nextIsActive }),
        }
      );

      const payload = (await response.json()) as {
        organization?: { id: string; isActive: boolean };
        error?: string;
      };

      if (!response.ok || !payload.organization) {
        toast.error(payload.error ?? "Unable to update organization status.");
        return;
      }

      const nextOrgs = organizations.map((o) =>
        o.id === orgDialogTarget.id ? { ...o, isActive: nextIsActive } : o
      );
      const nextEvents = events.map((ev) =>
        ev.organization.id === orgDialogTarget.id
          ? {
              ...ev,
              organization: { ...ev.organization, isActive: nextIsActive },
            }
          : ev
      );

      setOrganizations(nextOrgs);
      setEvents(nextEvents);
      setOverview(recomputeOverview(nextOrgs, nextEvents));

      toast.success(
        nextIsActive
          ? `"${orgDialogTarget.name}" activated!`
          : `"${orgDialogTarget.name}" deactivated.`
      );
      setOrgDialogTarget(null);
      router.refresh();
    } catch {
      toast.error("Network error while updating organization status.");
    } finally {
      setIsUpdatingOrgStatus(false);
    }
  }

  function openEventModerationDialog(ev: AdminEventItem) {
    setEventDialogTarget(ev);
    setTakedownReason(ev.takedownReason ?? "");
  }

  async function handleConfirmEventTakedown() {
    if (!eventDialogTarget || isUpdatingTakedown) return;
    const nextTakenDown = !eventDialogTarget.isTakenDown;
    setIsUpdatingTakedown(true);

    try {
      const response = await fetch(
        `/api/admin/events/${eventDialogTarget.id}/takedown`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isTakenDown: nextTakenDown,
            ...(nextTakenDown && takedownReason.trim()
              ? { takedownReason: takedownReason.trim() }
              : {}),
          }),
        }
      );

      const payload = (await response.json()) as {
        event?: {
          id: string;
          isTakenDown: boolean;
          takedownReason: string | null;
        };
        error?: string;
      };

      if (!response.ok || !payload.event) {
        toast.error(payload.error ?? "Unable to update event moderation status.");
        return;
      }

      const updatedReason = payload.event.takedownReason;
      const nextEvents = events.map((ev) =>
        ev.id === eventDialogTarget.id
          ? {
              ...ev,
              isTakenDown: payload.event!.isTakenDown,
              takedownReason: updatedReason,
            }
          : ev
      );

      setEvents(nextEvents);
      setOverview(recomputeOverview(organizations, nextEvents));

      toast.success(
        nextTakenDown
          ? `"${eventDialogTarget.name}" taken down from public view.`
          : `"${eventDialogTarget.name}" restored.`
      );
      setEventDialogTarget(null);
      setTakedownReason("");
      router.refresh();
    } catch {
      toast.error("Network error while updating event status.");
    } finally {
      setIsUpdatingTakedown(false);
    }
  }

  return (
    <div className="min-h-screen bg-muted/25">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo href="/admin" />
            <Badge
              variant="outline"
              className="gap-1 border-primary/30 bg-primary/10 font-semibold text-primary"
            >
              <ShieldCheck className="size-3.5" />
              Platform Admin
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-none text-foreground">
                {admin.name}
              </p>
              <p className="mt-1 text-xs leading-none text-muted-foreground">
                {admin.email}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="gap-1.5"
            >
              {isLoggingOut ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LogOut className="size-3.5" />
              )}
              {isLoggingOut ? "Signing out..." : "Logout"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Page Heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Platform Administration Overview
            </h1>
            <p className="text-sm text-muted-foreground">
              Monitor organizations, oversee public events, and enforce platform
              safety controls.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw
              className={cn("size-3.5", isRefreshing && "animate-spin")}
            />
            {isRefreshing ? "Refreshing..." : "Refresh Data"}
          </Button>
        </div>

        {refreshError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Refresh error</AlertTitle>
            <AlertDescription>{refreshError}</AlertDescription>
          </Alert>
        )}

        {/* 4-Column Platform KPI Grid */}
        <section
          aria-label="Platform KPIs"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium uppercase tracking-wider">
                Total Organizations
              </CardDescription>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tracking-tight tabular-nums">
                {overview.totalOrganizations}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {overview.activeOrganizations} active ·{" "}
                {overview.deactivatedOrganizations} deactivated
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium uppercase tracking-wider">
                Total Events
              </CardDescription>
              <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Calendar className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tracking-tight tabular-nums">
                {overview.totalEvents}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {overview.publishedEvents} published &amp; active live
              </p>
            </CardContent>
          </Card>

          <Card>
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
                {overview.totalRegistrations}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Across all organizations &amp; events
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium uppercase tracking-wider">
                Taken-Down Events
              </CardDescription>
              <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                <ShieldAlert className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tracking-tight tabular-nums">
                {overview.takenDownEvents}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Moderated &amp; blocked from registration
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Organizations & Events Tabs */}
        <Tabs defaultValue="organizations" className="w-full space-y-4">
          <TabsList>
            <TabsTrigger value="organizations" className="gap-2 px-4">
              <Building2 className="size-4" />
              Organizations
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                {organizations.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="events" className="gap-2 px-4">
              <Calendar className="size-4" />
              All Events
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                {events.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Organizations */}
          <TabsContent value="organizations">
            <Card>
              <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Registered Organizations</CardTitle>
                  <CardDescription>
                    Activate or deactivate organization accounts across the
                    platform.
                  </CardDescription>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={orgSearch}
                    onChange={(e) => setOrgSearch(e.target.value)}
                    placeholder="Search org name, email, phone..."
                    className="pr-8 pl-8"
                  />
                  {orgSearch && (
                    <button
                      type="button"
                      onClick={() => setOrgSearch("")}
                      aria-label="Clear organization search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                {isRefreshing ? (
                  <div className="space-y-2 rounded-xl border p-4">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : filteredOrgs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
                    <Building2 className="mb-2 size-8 text-muted-foreground" />
                    <p className="text-sm font-semibold text-foreground">
                      {orgSearch.trim()
                        ? "No organizations match your search"
                        : "No organizations registered yet"}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                      {orgSearch.trim()
                        ? "Try clearing your search query to see all organizations."
                        : "Organizations will appear here as organizers create accounts."}
                    </p>
                    {orgSearch.trim() && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setOrgSearch("")}
                        className="mt-3"
                      >
                        Clear Search
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Organization</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead className="text-right">Events</TableHead>
                          <TableHead className="text-right">
                            Registrations
                          </TableHead>
                          <TableHead>Joined</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredOrgs.map((org) => (
                          <TableRow key={org.id}>
                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                <Avatar className="size-8 rounded-lg border">
                                  {org.logoUrl && (
                                    <AvatarImage
                                      src={org.logoUrl}
                                      alt={org.name}
                                      className="object-cover"
                                    />
                                  )}
                                  <AvatarFallback className="rounded-lg text-xs font-semibold">
                                    {getOrgInitials(org.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-foreground">
                                    {org.name}
                                  </p>
                                  <p className="truncate text-xs text-muted-foreground">
                                    {org.phone}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {org.email}
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {org.eventsCount}
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {org.registrationsCount}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                              <time
                                dateTime={org.createdAt}
                                suppressHydrationWarning
                              >
                                {formatDateShort(org.createdAt)}
                              </time>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "font-medium",
                                  org.isActive
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    : "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-400"
                                )}
                              >
                                {org.isActive ? "Active" : "Deactivated"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                variant={org.isActive ? "outline" : "default"}
                                size="xs"
                                onClick={() => setOrgDialogTarget(org)}
                                className={cn(
                                  "gap-1",
                                  org.isActive &&
                                    "border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                )}
                              >
                                {org.isActive ? (
                                  <>
                                    <ShieldOff className="size-3.5" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="size-3.5" />
                                    Activate
                                  </>
                                )}
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: All Events */}
          <TabsContent value="events">
            <Card>
              <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>All Platform Events</CardTitle>
                  <CardDescription>
                    Inspect events from every organization and take down or
                    restore events if needed.
                  </CardDescription>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="Search event, slug, org..."
                    className="pr-8 pl-8"
                  />
                  {eventSearch && (
                    <button
                      type="button"
                      onClick={() => setEventSearch("")}
                      aria-label="Clear event search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                {isRefreshing ? (
                  <div className="space-y-2 rounded-xl border p-4">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
                    <Calendar className="mb-2 size-8 text-muted-foreground" />
                    <p className="text-sm font-semibold text-foreground">
                      {eventSearch.trim()
                        ? "No events match your search"
                        : "No events created on the platform yet"}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                      {eventSearch.trim()
                        ? "Clear your search filter to see all platform events."
                        : "Events created by organizations will appear here."}
                    </p>
                    {eventSearch.trim() && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEventSearch("")}
                        className="mt-3"
                      >
                        Clear Search
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Event</TableHead>
                          <TableHead>Organization</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">
                            Registrations
                          </TableHead>
                          <TableHead>Public Link</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredEvents.map((ev) => (
                          <TableRow key={ev.id}>
                            <TableCell>
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-medium text-foreground">
                                  {ev.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {ev.category} ·{" "}
                                  <span className="font-mono">
                                    /event/{ev.slug}
                                  </span>
                                </p>
                                {ev.isTakenDown && ev.takedownReason && (
                                  <p className="max-w-xs truncate text-[11px] text-destructive">
                                    Reason: {ev.takedownReason}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-0.5">
                                <p className="text-sm font-medium text-foreground">
                                  {ev.organization.name}
                                </p>
                                {!ev.organization.isActive && (
                                  <Badge
                                    variant="outline"
                                    className="border-destructive/30 bg-destructive/10 text-[10px] text-destructive"
                                  >
                                    Org Deactivated
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                              <time
                                dateTime={ev.startTime}
                                suppressHydrationWarning
                              >
                                {formatDateShort(ev.startTime)}
                              </time>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="secondary">{ev.status}</Badge>
                                {ev.isTakenDown && (
                                  <Badge
                                    variant="outline"
                                    className="border-destructive/30 bg-destructive/10 font-medium text-destructive"
                                  >
                                    Taken Down
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {ev.registrationsCount}
                            </TableCell>
                            <TableCell>
                              {ev.status !== "DRAFT" ? (
                                <a
                                  href={`/event/${ev.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                  Open
                                  <ExternalLink className="size-3" />
                                </a>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  Draft
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                variant={
                                  ev.isTakenDown ? "outline" : "destructive"
                                }
                                size="xs"
                                onClick={() => openEventModerationDialog(ev)}
                                className="gap-1"
                              >
                                {ev.isTakenDown ? (
                                  <>
                                    <RotateCcw className="size-3.5" />
                                    Restore
                                  </>
                                ) : (
                                  <>
                                    <ShieldAlert className="size-3.5" />
                                    Take Down
                                  </>
                                )}
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Organization Activate / Deactivate Confirmation */}
      <AlertDialog
        open={Boolean(orgDialogTarget)}
        onOpenChange={(open) => {
          if (!open && !isUpdatingOrgStatus) setOrgDialogTarget(null);
        }}
      >
        <AlertDialogContent>
          {orgDialogTarget && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {orgDialogTarget.isActive
                    ? `Deactivate "${orgDialogTarget.name}"?`
                    : `Activate "${orgDialogTarget.name}"?`}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {orgDialogTarget.isActive
                    ? "Deactivating this organization immediately blocks them from signing in and revokes access to their dashboard."
                    : "Activating this organization restores their login and event management access."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isUpdatingOrgStatus}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  variant={
                    orgDialogTarget.isActive ? "destructive" : "default"
                  }
                  onClick={handleConfirmOrgStatus}
                  disabled={isUpdatingOrgStatus}
                >
                  {isUpdatingOrgStatus && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {isUpdatingOrgStatus
                    ? "Updating..."
                    : orgDialogTarget.isActive
                      ? "Deactivate Organization"
                      : "Activate Organization"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>

      {/* Event Take Down / Restore Dialog */}
      <Dialog
        open={Boolean(eventDialogTarget)}
        onOpenChange={(open) => {
          if (!open && !isUpdatingTakedown) {
            setEventDialogTarget(null);
            setTakedownReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          {eventDialogTarget && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {eventDialogTarget.isTakenDown
                    ? `Restore "${eventDialogTarget.name}"?`
                    : `Take down "${eventDialogTarget.name}"?`}
                </DialogTitle>
                <DialogDescription>
                  {eventDialogTarget.isTakenDown
                    ? "Restoring this event removes the takedown block so its public status applies normally again."
                    : "Taking down this event immediately hides its public registration page behind a platform removal notice and blocks new registrations."}
                </DialogDescription>
              </DialogHeader>

              {!eventDialogTarget.isTakenDown && (
                <div className="space-y-2 py-2">
                  <Label htmlFor="takedown-reason" className="text-xs">
                    Takedown Reason (Optional)
                  </Label>
                  <Textarea
                    id="takedown-reason"
                    rows={3}
                    maxLength={500}
                    value={takedownReason}
                    onChange={(e) => setTakedownReason(e.target.value)}
                    placeholder="e.g., Violates platform community guidelines or contains misleading details."
                    disabled={isUpdatingTakedown}
                  />
                  <p className="text-right text-[11px] text-muted-foreground">
                    {takedownReason.length}/500
                  </p>
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEventDialogTarget(null);
                    setTakedownReason("");
                  }}
                  disabled={isUpdatingTakedown}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={
                    eventDialogTarget.isTakenDown ? "default" : "destructive"
                  }
                  onClick={handleConfirmEventTakedown}
                  disabled={isUpdatingTakedown}
                >
                  {isUpdatingTakedown && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {isUpdatingTakedown
                    ? "Updating..."
                    : eventDialogTarget.isTakenDown
                      ? "Restore Event"
                      : "Confirm Take Down"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
