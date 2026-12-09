"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LogoutButton } from "@/components/dashboard/logout-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "cn";

export interface DashboardOrgSummary {
  id: string;
  name: string;
  email: string;
  logoUrl: string | null;
}

interface DashboardShellProps {
  org: DashboardOrgSummary;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

const NAV_ITEMS = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
];

export function DashboardShell({ org, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDropdownLoggingOut, setIsDropdownLoggingOut] = useState(false);

  const initials = getInitials(org.name);

  async function handleDropdownLogout() {
    if (isDropdownLoggingOut) return;
    setIsDropdownLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsDropdownLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex h-16 items-center border-b px-5">
          <BrandLogo href="/dashboard" />
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div className="space-y-6">
            {/* Active Organization Pill */}
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <Avatar className="size-10 rounded-lg border bg-background">
                {org.logoUrl && (
                  <AvatarImage
                    src={org.logoUrl}
                    alt={`${org.name} logo`}
                    className="rounded-lg object-cover"
                  />
                )}
                <AvatarFallback className="rounded-lg text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {org.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {org.email}
                </p>
              </div>
            </div>

            <nav aria-label="Dashboard navigation" className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Workspace
              </p>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="rounded-lg border border-dashed bg-muted/20 p-3 text-xs text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-foreground">
                <ShieldCheck className="size-3.5 text-emerald-600" />
                Tenant Isolation Active
              </div>
              Events, builders, and attendee tools will appear here as Modules
              2–9 are added.
            </div>
          </div>

          <div className="border-t pt-4">
            <LogoutButton
              variant="ghost"
              size="default"
              className="w-full justify-start text-muted-foreground hover:text-destructive"
            />
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r bg-background transition-transform duration-200 md:hidden",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <BrandLogo href="/dashboard" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <Avatar className="size-10 rounded-lg border bg-background">
                {org.logoUrl && (
                  <AvatarImage
                    src={org.logoUrl}
                    alt={`${org.name} logo`}
                    className="rounded-lg object-cover"
                  />
                )}
                <AvatarFallback className="rounded-lg text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{org.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {org.email}
                </p>
              </div>
            </div>

            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="border-t pt-4">
            <LogoutButton
              variant="outline"
              size="default"
              className="w-full justify-center"
            />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex size-9 items-center justify-center rounded-lg border bg-background text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                Organization Dashboard
              </h1>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                Module 1
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Avatar size="sm" className="rounded-md">
                  {org.logoUrl && (
                    <AvatarImage
                      src={org.logoUrl}
                      alt={`${org.name} logo`}
                      className="rounded-md object-cover"
                    />
                  )}
                  <AvatarFallback className="rounded-md text-[11px] font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-36 truncate sm:inline">
                  {org.name}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {org.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {org.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleDropdownLogout}
                  disabled={isDropdownLoggingOut}
                >
                  {isDropdownLoggingOut ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
