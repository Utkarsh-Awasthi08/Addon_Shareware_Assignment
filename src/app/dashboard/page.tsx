import { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedOrg } from "@/lib/auth";
import { getOrganizationDashboardData } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "View organization event metrics, upcoming and past events, and recent registrations.",
};

async function DashboardDataView() {
  const org = await requireAuthenticatedOrg();
  const dashboardData = await getOrganizationDashboardData(org.id);

  return <DashboardOverview orgName={org.name} initialData={dashboardData} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-28 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl sm:col-span-2 lg:col-span-1" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <DashboardDataView />
    </Suspense>
  );
}
