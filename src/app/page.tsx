import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Layers,
  LayoutTemplate,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAuthenticatedOrg } from "@/lib/auth";
import { cn } from "cn";

async function HeaderAuthActions() {
  const org = await getAuthenticatedOrg();

  if (org) {
    return (
      <Link
        href="/dashboard"
        className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
      >
        Open Dashboard
        <ArrowRight className="size-3.5" />
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
      >
        Get started
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

async function HeroActions() {
  const org = await getAuthenticatedOrg();

  if (org) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/dashboard"
          className={cn(buttonVariants({ size: "lg" }), "gap-2 px-6")}
        >
          Go to {org.name} Dashboard
          <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
      <Link
        href="/register"
        className={cn(buttonVariants({ size: "lg" }), "w-full gap-2 px-6 sm:w-auto")}
      >
        Register Organization
        <ArrowRight className="size-4" />
      </Link>
      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "w-full px-6 sm:w-auto"
        )}
      >
        Organization Sign In
      </Link>
    </div>
  );
}

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Multi-Tenant Security",
    description:
      "Server-enforced organization isolation with HTTP-only JWT sessions and hashed credentials.",
  },
  {
    icon: LayoutTemplate,
    title: "No-Code Landing Pages",
    description:
      "Build custom event pages with modular sections, branding, and live preview before publishing.",
  },
  {
    icon: Layers,
    title: "Dynamic Registration Forms",
    description:
      "Tailor participant questions with flexible field types and automatic validation.",
  },
  {
    icon: Ticket,
    title: "Free Ticketing & Capacity",
    description:
      "Control attendee quotas across ticket categories with real-time seat tracking.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <Suspense fallback={<Skeleton className="h-8 w-32 rounded-lg" />}>
            <HeaderAuthActions />
          </Suspense>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-muted/50 via-background to-background px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl space-y-6 text-center">
            <Badge variant="secondary" className="px-3 py-1 text-xs">
              Free Event Management &amp; Registration Platform
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Launch polished event pages and collect registrations effortlessly
            </h1>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Built for student clubs, developer communities, and organizations.
              Sign up once to manage events, design no-code landing pages,
              customize registration forms, and export attendee lists.
            </p>

            <Suspense
              fallback={
                <div className="flex justify-center gap-3">
                  <Skeleton className="h-10 w-44 rounded-lg" />
                  <Skeleton className="h-10 w-40 rounded-lg" />
                </div>
              }
            >
              <HeroActions />
            </Suspense>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="bg-card/60">
                  <CardContent className="space-y-3 p-5">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </div>
                    <h2 className="text-base font-semibold tracking-tight">
                      {feature.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t bg-muted/20 py-6 text-center text-xs text-muted-foreground">
        EventCraft — Organization Event Management &amp; Registration Platform
      </footer>
    </div>
  );
}
