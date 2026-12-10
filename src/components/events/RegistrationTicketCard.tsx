"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  Printer,
  Ticket,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { StoredFormEntry } from "@/lib/registrationHelpers";
import { cn } from "cn";

export interface RegistrationConfirmationViewData {
  registrationCode: string;
  ticketCategoryName: string | null;
  participantName: string | null;
  participantEmail: string | null;
  createdAt: string;
  entries: StoredFormEntry[];
  event: {
    name: string;
    slug: string;
    category: string;
    startTime: string;
    endTime: string;
    isOnline: boolean;
    venue: string;
    organizerName: string;
    contactEmail: string;
    contactPhone: string | null;
  };
}

interface RegistrationTicketCardProps {
  data: RegistrationConfirmationViewData;
  qrDataUrl: string;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function formatTimeRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${fmt.format(new Date(startIso))} – ${fmt.format(new Date(endIso))}`;
}

function formatEntryValue(value: string | string[]): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "—";
  }
  return value && value.trim().length > 0 ? value : "—";
}

export function RegistrationTicketCard({
  data,
  qrDataUrl,
}: RegistrationTicketCardProps) {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(data.registrationCode);
      setCopied(true);
      toast.success("Registration ID copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy Registration ID.");
    }
  }

  async function handleDownloadTicketPng() {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      const width = 920;
      const height = 440;
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      // Background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      // Left dark accent header strip
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, width, 96);

      ctx.fillStyle = "#a1a1aa";
      ctx.font = "600 13px sans-serif";
      ctx.fillText("EVENTCRAFT · FREE ENTRY PASS", 36, 36);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 26px sans-serif";
      ctx.fillText(data.event.name.slice(0, 48), 36, 70);

      // Border
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, width - 2, height - 2);

      // Left details
      ctx.fillStyle = "#71717a";
      ctx.font = "600 12px sans-serif";
      ctx.fillText("ATTENDEE", 36, 140);
      ctx.fillStyle = "#09090b";
      ctx.font = "700 20px sans-serif";
      ctx.fillText(
        (data.participantName || "Participant").slice(0, 36),
        36,
        166
      );

      ctx.fillStyle = "#71717a";
      ctx.font = "600 12px sans-serif";
      ctx.fillText("TICKET CATEGORY", 36, 212);
      ctx.fillStyle = "#09090b";
      ctx.font = "600 16px sans-serif";
      ctx.fillText(data.ticketCategoryName || "Free Admission", 36, 236);

      ctx.fillStyle = "#71717a";
      ctx.font = "600 12px sans-serif";
      ctx.fillText("DATE & TIME", 36, 282);
      ctx.fillStyle = "#09090b";
      ctx.font = "500 15px sans-serif";
      ctx.fillText(
        `${formatDate(data.event.startTime)} · ${formatTimeRange(
          data.event.startTime,
          data.event.endTime
        )}`.slice(0, 56),
        36,
        306
      );

      ctx.fillStyle = "#71717a";
      ctx.font = "600 12px sans-serif";
      ctx.fillText(data.event.isOnline ? "PLATFORM" : "VENUE", 36, 352);
      ctx.fillStyle = "#09090b";
      ctx.font = "500 15px sans-serif";
      ctx.fillText(data.event.venue.slice(0, 54), 36, 376);

      // Dashed divider before QR stub
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "#d4d4d8";
      ctx.beginPath();
      ctx.moveTo(620, 112);
      ctx.lineTo(620, height - 24);
      ctx.stroke();
      ctx.restore();

      // QR Code
      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR load error"));
        qrImg.src = qrDataUrl;
      });
      ctx.drawImage(qrImg, 668, 130, 200, 200);

      ctx.fillStyle = "#09090b";
      ctx.font = "700 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText(data.registrationCode, 768, 362);

      ctx.fillStyle = "#71717a";
      ctx.font = "500 12px sans-serif";
      ctx.fillText("Scan at check-in", 768, 386);

      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = `${data.registrationCode}-${data.event.slug}-ticket.png`;
      link.click();
      toast.success("Ticket downloaded!");
    } catch {
      toast.error("Unable to download ticket PNG. Try Print Ticket instead.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="print:hidden">
        <Link
          href={`/event/${data.event.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to {data.event.name}
        </Link>
      </div>

      {/* Celebratory Confirmation Header */}
      <Card className="border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.06] via-background to-background print:border print:bg-white">
        <CardContent className="flex flex-col items-center gap-4 p-6 text-center sm:p-8">
          <div className="flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-8" />
          </div>

          <div className="space-y-1.5">
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
              Registration Confirmed
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              You&apos;re Registered!
            </h1>
            <p className="mx-auto max-w-lg text-sm text-muted-foreground">
              {data.participantEmail
                ? `A confirmation email with your registration details has been queued for ${data.participantEmail}.`
                : "Your free seat is confirmed. Keep your Registration ID and QR pass handy."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 print:hidden">
            <Button
              type="button"
              size="sm"
              onClick={handleDownloadTicketPng}
              disabled={isDownloading}
              className="gap-1.5"
            >
              <Download className="size-4" />
              Download QR Ticket
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="gap-1.5"
            >
              <Printer className="size-4" />
              Print Ticket
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Printable QR Pass + Event Info */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{data.event.name}</CardTitle>
                <CardDescription>
                  Organized by {data.event.organizerName}
                </CardDescription>
              </div>
              <Badge variant="outline">{data.event.category}</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-5 text-sm">
            <div className="flex items-start gap-3">
              <User className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Attendee
                </p>
                <p className="font-semibold text-foreground">
                  {data.participantName || "Participant"}
                </p>
                {data.participantEmail && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="size-3" />
                    {data.participantEmail}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Ticket Category
                </p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {data.ticketCategoryName || "Free Admission"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  >
                    Free
                  </Badge>
                </div>
              </div>
            </div>

            <Separator />

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p
                  className="font-medium text-foreground"
                  suppressHydrationWarning
                >
                  {formatDate(data.event.startTime)}
                </p>
                <p
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  suppressHydrationWarning
                >
                  <Clock className="size-3" />
                  {formatTimeRange(data.event.startTime, data.event.endTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              {data.event.isOnline ? (
                <Globe className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              ) : (
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )}
              <div>
                <p className="font-medium text-foreground">
                  {data.event.isOnline ? "Online Access" : "Venue"}
                </p>
                <p className="break-words text-xs text-muted-foreground">
                  {data.event.venue}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* QR Pass Card */}
        <Card className="flex flex-col items-center justify-center p-6 text-center lg:col-span-5">
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Check-In QR Pass
          </p>

          <div className="overflow-hidden rounded-xl border bg-white p-3 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR ticket for ${data.registrationCode}`}
              className="size-44"
            />
          </div>

          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted-foreground">Registration ID</p>
            <div className="inline-flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-1.5">
              <span className="font-mono text-base font-bold tracking-wider text-foreground">
                {data.registrationCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy Registration ID"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground print:hidden"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Submitted Form Details */}
      <Card>
        <CardHeader className="border-b pb-4">
          <CardTitle className="text-base">Submitted Details</CardTitle>
          <CardDescription>
            Responses recorded with your registration.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          {data.entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No additional details recorded.
            </p>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              {data.entries.map((entry) => {
                const isUploadedFile =
                  (entry.type === "file" ||
                    (typeof entry.value === "string" &&
                      entry.value.startsWith("/api/uploads/registrations/"))) &&
                  typeof entry.value === "string" &&
                  entry.value.trim().length > 0;

                return (
                  <div
                    key={entry.fieldId}
                    className="space-y-1 rounded-lg border bg-muted/20 p-3.5"
                  >
                    <dt className="text-xs font-medium text-muted-foreground">
                      {entry.label}
                    </dt>
                    <dd className="break-words text-sm font-medium text-foreground">
                      {isUploadedFile ? (
                        <a
                          href={entry.value as string}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary underline underline-offset-4 hover:opacity-85"
                        >
                          <FileText className="size-3.5" />
                          View / Download File
                          <ExternalLink className="size-3.5" />
                        </a>
                      ) : (
                        formatEntryValue(entry.value)
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-center pt-2 print:hidden">
        <Link
          href={`/event/${data.event.slug}`}
          className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
        >
          <ArrowLeft className="size-4" />
          Return to Event Page
        </Link>
      </div>
    </div>
  );
}
