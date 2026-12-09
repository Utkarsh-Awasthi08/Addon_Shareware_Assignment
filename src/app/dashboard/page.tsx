import { Suspense } from "react";
import type { Metadata } from "next";
import {
  Building2,
  CalendarPlus,
  CheckCircle2,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Manage your organization profile and upcoming events.",
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

async function DashboardOverview() {
  const org = await requireAuthenticatedOrg();
  const initials = getInitials(org.name);
  const joinedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(org.createdAt);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="border-primary/15 bg-gradient-to-br from-background via-background to-muted/40">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar className="size-16 shrink-0 rounded-xl border bg-background shadow-xs">
              {org.logoUrl && (
                <AvatarImage
                  src={org.logoUrl}
                  alt={`${org.name} logo`}
                  className="rounded-xl object-cover"
                />
              )}
              <AvatarFallback className="rounded-xl text-base font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                  Welcome, {org.name}
                </h2>
                <Badge className="gap-1 bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/10 dark:text-emerald-400">
                  <CheckCircle2 className="size-3" />
                  Verified Session
                </Badge>
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Your organization account is active and isolated on the server.
                This workspace is ready for event management features in the
                upcoming modules.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Organization Profile Card */}
        <Card className="lg:col-span-3">
          <CardHeader className="border-b pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-muted-foreground" />
                <CardTitle>Organization Profile</CardTitle>
              </div>
              <Badge variant="outline">Active Tenant</Badge>
            </div>
            <CardDescription>
              Details registered for your organization account.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Email
                </p>
                <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Mail className="size-3.5 text-muted-foreground" />
                  <span className="truncate">{org.email}</span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Phone
                </p>
                <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Phone className="size-3.5 text-muted-foreground" />
                  <span>{org.phone}</span>
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Description
              </p>
              {org.description ? (
                <p className="text-sm leading-relaxed text-foreground/90">
                  {org.description}
                </p>
              ) : (
                <p className="text-sm italic text-muted-foreground">
                  No organization description provided yet.
                </p>
              )}
            </div>

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Member since {joinedDate}</span>
              <span className="font-mono">Org ID: {org.id}</span>
            </div>
          </CardContent>
        </Card>

        {/* Placeholder Upcoming Modules Card */}
        <Card className="flex flex-col justify-between border-dashed lg:col-span-2">
          <CardHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarPlus className="size-5" />
            </div>
            <CardTitle>Event Workspace Ready</CardTitle>
            <CardDescription>
              Module 1 (Organization Auth &amp; Isolation) is complete.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <p className="text-xs leading-relaxed">
                All private routes and APIs verify your HTTP-only JWT session
                and scope records strictly to your organization ID.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs leading-relaxed">
                Next up in Modules 2–9: Event stats, event creation, no-code
                landing page builder, dynamic forms, free ticketing, and CSV
                exports.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-32 w-full rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-5">
            <Skeleton className="h-60 rounded-xl lg:col-span-3" />
            <Skeleton className="h-60 rounded-xl lg:col-span-2" />
          </div>
        </div>
      }
    >
      <DashboardOverview />
    </Suspense>
  );
}
