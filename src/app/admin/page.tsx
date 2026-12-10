import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedAdmin } from "@/lib/admin-auth";
import { getAdminPanelData } from "@/lib/admin-dashboard";

export const metadata: Metadata = {
  title: "Platform Admin Panel",
  description:
    "Platform-wide oversight for organizations, events, registrations, and moderation.",
};

async function AdminDashboardContent() {
  const admin = await requireAuthenticatedAdmin();
  const data = await getAdminPanelData();

  return <AdminDashboardClient admin={admin} initialData={data} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <Skeleton className="h-14 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
