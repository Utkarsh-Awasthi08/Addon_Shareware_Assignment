import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import QRCode from "qrcode";
import { BrandLogo } from "@/components/brand-logo";
import { RegistrationTicketCard } from "@/components/events/RegistrationTicketCard";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicRegistrationByCode } from "@/lib/events";

export const metadata: Metadata = {
  title: "Registration Confirmed",
  description: "Your event registration confirmation and downloadable QR ticket.",
  robots: { index: false, follow: false },
};

async function ConfirmationContent({
  params,
}: {
  params: Promise<{ slug: string; registrationCode: string }>;
}) {
  await connection();
  const { slug, registrationCode } = await params;

  const registration = await getPublicRegistrationByCode(registrationCode);
  if (!registration || registration.event.slug !== slug.trim().toLowerCase()) {
    notFound();
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
  const confirmationUrl = `${appUrl}/event/${registration.event.slug}/confirmation/${registration.registrationCode}`;

  const qrPayload = JSON.stringify({
    registrationCode: registration.registrationCode,
    eventSlug: registration.event.slug,
    confirmationUrl,
  });

  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 1,
    color: {
      dark: "#09090b",
      light: "#ffffff",
    },
  });

  return <RegistrationTicketCard data={registration} qrDataUrl={qrDataUrl} />;
}

export default function RegistrationConfirmationPage({
  params,
}: {
  params: Promise<{ slug: string; registrationCode: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30 print:bg-white">
      <header className="border-b bg-background px-4 py-4 sm:px-6 print:hidden">
        <div className="mx-auto max-w-4xl">
          <BrandLogo />
        </div>
      </header>

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12 print:p-0">
        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl space-y-6">
              <Skeleton className="h-56 w-full rounded-xl" />
              <div className="grid gap-6 lg:grid-cols-12">
                <Skeleton className="h-64 rounded-xl lg:col-span-7" />
                <Skeleton className="h-64 rounded-xl lg:col-span-5" />
              </div>
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
          }
        >
          <ConfirmationContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
