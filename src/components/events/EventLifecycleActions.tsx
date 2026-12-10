"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  ClipboardList,
  LayoutTemplate,
  Loader2,
  Pencil,
  Ticket,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

type EventStatusValue = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

interface EventLifecycleActionsProps {
  eventId: string;
  eventName: string;
  status: EventStatusValue;
  registrationsCount: number;
}

export function EventLifecycleActions({
  eventId,
  eventName,
  status,
  registrationsCount,
}: EventLifecycleActionsProps) {
  const router = useRouter();
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirmCancel() {
    if (isCancelling) return;
    setIsCancelling(true);

    try {
      const response = await fetch(`/api/events/${eventId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Unable to cancel event.");
        return;
      }

      toast.success(`"${eventName}" has been cancelled.`);
      setCancelDialogOpen(false);
      router.refresh();
    } catch {
      toast.error("Network error while cancelling event. Please try again.");
    } finally {
      setIsCancelling(false);
    }
  }

  async function handleConfirmDelete() {
    if (isDeleting) return;
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
      });

      const payload = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.deleted) {
        toast.error(payload.error ?? "Unable to delete event.");
        return;
      }

      toast.success(`"${eventName}" permanently deleted.`);
      setDeleteDialogOpen(false);
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Network error while deleting event. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 self-start">
        <Link
          href={`/dashboard/events/${eventId}/edit`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-1.5"
          )}
        >
          <Pencil className="size-3.5" />
          Edit Event Details
        </Link>

        <Link
          href={`/dashboard/events/${eventId}/tickets`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-1.5"
          )}
        >
          <Ticket className="size-3.5" />
          Ticket Categories
        </Link>

        <Link
          href={`/dashboard/events/${eventId}/form-builder`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-1.5"
          )}
        >
          <ClipboardList className="size-3.5" />
          Form Builder
        </Link>

        <Link
          href={`/dashboard/events/${eventId}/builder`}
          className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
        >
          <LayoutTemplate className="size-3.5" />
          Landing Page Builder
        </Link>

        {status !== "CANCELLED" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCancelDialogOpen(true)}
            className="gap-1.5 border-amber-500/40 text-amber-700 hover:bg-amber-500/10 hover:text-amber-800 dark:text-amber-400"
          >
            <Ban className="size-3.5" />
            Cancel Event
          </Button>
        )}

        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => setDeleteDialogOpen(true)}
          className="gap-1.5"
        >
          <Trash2 className="size-3.5" />
          Delete Event
        </Button>
      </div>

      {/* Cancel Event Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel &ldquo;{eventName}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              Cancelling this event will immediately disable all registrations
              and display a clear &ldquo;This event has been cancelled&rdquo;
              notice on the public event page. Existing registration records
              will remain accessible in your dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>
              Keep Event
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCancel}
              disabled={isCancelling}
              className="bg-amber-600 text-white hover:bg-amber-700"
            >
              {isCancelling && <Loader2 className="size-4 animate-spin" />}
              {isCancelling ? "Cancelling..." : "Confirm Cancellation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Event Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &ldquo;{eventName}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Permanently deleting this event will
              also delete its landing page configuration, all ticket categories,
              and{" "}
              <span className="font-semibold text-foreground">
                {registrationsCount}{" "}
                {registrationsCount === 1 ? "registration" : "registrations"}
              </span>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              {isDeleting ? "Deleting..." : "Permanently Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
