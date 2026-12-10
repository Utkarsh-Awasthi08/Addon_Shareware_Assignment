"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  EyeOff,
  Globe,
  Link2,
  Loader2,
  Lock,
  Rocket,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EVENT_SLUG_REGEX } from "@/lib/validations/event";
import { cn } from "cn";

type EventStatusValue = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

interface PublishingPanelProps {
  eventId: string;
  initialStatus: EventStatusValue;
  initialSlug: string;
  fallbackOrigin: string;
}

const emptySubscribe = () => () => {};

function getStatusDisplay(status: EventStatusValue): {
  label: string;
  description: string;
  badgeClass: string;
} {
  switch (status) {
    case "PUBLISHED":
      return {
        label: "Published",
        description:
          "Your event landing page is live and accepting registrations (subject to capacity and schedule).",
        badgeClass:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      };
    case "CLOSED":
      return {
        label: "Registrations Closed",
        description:
          "Your public event page stays visible, while registration submissions are paused.",
        badgeClass:
          "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        description:
          "This event is cancelled. Its public page shows a cancellation notice with registrations disabled.",
        badgeClass:
          "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-400",
      };
    case "DRAFT":
    default:
      return {
        label: "Draft",
        description:
          "Only your organization can view this event. Publish when your landing page and form are ready.",
        badgeClass: "border-border bg-secondary text-secondary-foreground",
      };
  }
}

export function PublishingPanel({
  eventId,
  initialStatus,
  initialSlug,
  fallbackOrigin,
}: PublishingPanelProps) {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [status, setStatus] = useState<EventStatusValue>(initialStatus);
  const [slug, setSlug] = useState(initialSlug);
  const [slugDraft, setSlugDraft] = useState(initialSlug);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingSlug, setIsUpdatingSlug] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const origin =
    isClient && typeof window !== "undefined"
      ? window.location.origin
      : fallbackOrigin;
  const publicPath = `/event/${slug}`;
  const fullPublicUrl = `${origin.replace(/\/$/, "")}${publicPath}`;
  const isPubliclyVisible =
    status === "PUBLISHED" || status === "CLOSED" || status === "CANCELLED";
  const statusMeta = getStatusDisplay(status);
  const slugChanged = slugDraft.trim().toLowerCase() !== slug;

  async function updateStatus(nextStatus: "PUBLISHED" | "DRAFT" | "CLOSED") {
    if (isUpdatingStatus || isUpdatingSlug) return;
    setError(null);
    setIsUpdatingStatus(true);

    try {
      const response = await fetch(`/api/events/${eventId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const payload = (await response.json()) as {
        event?: { status: EventStatusValue; slug: string };
        error?: string;
      };

      if (!response.ok || !payload.event) {
        const msg = payload.error ?? "Unable to update publishing status.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setStatus(payload.event.status);
      setSlug(payload.event.slug);
      setSlugDraft(payload.event.slug);

      const messageMap = {
        PUBLISHED: "Event is now published and live!",
        DRAFT: "Event unpublished and moved back to draft.",
        CLOSED: "Registrations closed for this event.",
      };
      toast.success(messageMap[nextStatus]);
      router.refresh();
    } catch {
      const msg = "Network error while updating publishing status.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleSlugSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isUpdatingStatus || isUpdatingSlug || !slugChanged) return;
    setError(null);

    const normalized = slugDraft.trim().toLowerCase();
    if (
      normalized.length < 3 ||
      normalized.length > 80 ||
      !EVENT_SLUG_REGEX.test(normalized)
    ) {
      const msg =
        "Slug must be 3–80 characters using lowercase letters, numbers, and hyphens.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const targetStatus =
      status === "PUBLISHED" || status === "CLOSED" ? status : "DRAFT";

    setIsUpdatingSlug(true);
    try {
      const response = await fetch(`/api/events/${eventId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus, slug: normalized }),
      });

      const payload = (await response.json()) as {
        event?: { status: EventStatusValue; slug: string };
        error?: string;
      };

      if (!response.ok || !payload.event) {
        const msg = payload.error ?? "Unable to update event URL slug.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setSlug(payload.event.slug);
      setSlugDraft(payload.event.slug);
      toast.success("Public event URL updated!");
      router.refresh();
    } catch {
      const msg = "Network error while updating public URL.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUpdatingSlug(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(fullPublicUrl);
      setCopied(true);
      toast.success("Public event link copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link automatically.");
    }
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Globe className="size-4 text-primary" />
            <CardTitle>Publishing &amp; Public Link</CardTitle>
            <Badge
              variant="outline"
              className={cn("font-semibold", statusMeta.badgeClass)}
            >
              {statusMeta.label}
            </Badge>
          </div>
          <CardDescription>{statusMeta.description}</CardDescription>
        </div>

        {/* Status Transition Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {status === "DRAFT" && (
            <Button
              type="button"
              size="sm"
              onClick={() => updateStatus("PUBLISHED")}
              disabled={isUpdatingStatus || isUpdatingSlug}
              className="gap-1.5"
            >
              {isUpdatingStatus ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Rocket className="size-4" />
              )}
              Publish Event
            </Button>
          )}

          {status === "PUBLISHED" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateStatus("CLOSED")}
                disabled={isUpdatingStatus || isUpdatingSlug}
                className="gap-1.5"
              >
                {isUpdatingStatus ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Lock className="size-4" />
                )}
                Close Registrations
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => updateStatus("DRAFT")}
                disabled={isUpdatingStatus || isUpdatingSlug}
                className="gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <EyeOff className="size-4" />
                Unpublish
              </Button>
            </>
          )}

          {status === "CLOSED" && (
            <>
              <Button
                type="button"
                size="sm"
                onClick={() => updateStatus("PUBLISHED")}
                disabled={isUpdatingStatus || isUpdatingSlug}
                className="gap-1.5"
              >
                {isUpdatingStatus ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                Reopen Registrations
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateStatus("DRAFT")}
                disabled={isUpdatingStatus || isUpdatingSlug}
                className="gap-1.5"
              >
                <EyeOff className="size-4" />
                Unpublish
              </Button>
            </>
          )}

          {status === "CANCELLED" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateStatus("DRAFT")}
              disabled={isUpdatingStatus || isUpdatingSlug}
              className="gap-1.5"
            >
              {isUpdatingStatus ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <EyeOff className="size-4" />
              )}
              Restore to Draft
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Publishing action failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Public Link Box (shown when PUBLISHED or CLOSED) */}
        {isPubliclyVisible && (
          <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Shareable Public Event URL
              </p>
              <p className="flex items-center gap-1.5 truncate font-mono text-sm font-medium text-foreground">
                <Link2 className="size-3.5 shrink-0 text-primary" />
                <span className="truncate">{fullPublicUrl}</span>
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy Link
                  </>
                )}
              </Button>

              <a
                href={publicPath}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
              >
                Open Public Page
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Custom URL Slug Editor */}
        <form
          onSubmit={handleSlugSave}
          className="flex flex-col gap-2.5 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="custom-slug" className="text-xs">
              Public URL Slug
            </Label>
            <div className="flex items-center overflow-hidden rounded-lg border bg-background focus-within:ring-2 focus-within:ring-ring/50">
              <span className="border-r bg-muted/40 px-3 py-1.5 font-mono text-xs text-muted-foreground">
                /event/
              </span>
              <Input
                id="custom-slug"
                value={slugDraft}
                onChange={(e) => {
                  setError(null);
                  setSlugDraft(e.target.value.toLowerCase());
                }}
                placeholder="techfest-2027"
                className="border-0 font-mono text-xs shadow-none focus-visible:ring-0"
                disabled={isUpdatingSlug || isUpdatingStatus}
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="outline"
            size="default"
            disabled={!slugChanged || isUpdatingSlug || isUpdatingStatus}
            className="gap-1.5 self-start sm:self-auto"
          >
            {isUpdatingSlug && <Loader2 className="size-3.5 animate-spin" />}
            Update URL
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
