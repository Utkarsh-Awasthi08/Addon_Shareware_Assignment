import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireAuthenticatedOrg } from "@/lib/auth";
import DashboardLoading from "./loading";

async function AuthenticatedDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const org = await requireAuthenticatedOrg();

  return (
    <DashboardShell
      org={{
        id: org.id,
        name: org.name,
        email: org.email,
        logoUrl: org.logoUrl,
      }}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AuthenticatedDashboardLayout>{children}</AuthenticatedDashboardLayout>
    </Suspense>
  );
}
