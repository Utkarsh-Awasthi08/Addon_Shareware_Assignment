"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Lock,
  Plus,
  Save,
  Ticket,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { computeRegistrationAvailability } from "@/lib/registrationAvailability";
import {
  ticketsConfigPayloadSchema,
  validateRegistrationWindowAgainstEvent,
} from "@/lib/validations/tickets";
import { cn } from "cn";
import {
  TICKET_CATEGORY_PRESETS,
  type RegistrationAvailability,
  type TicketCategoryPreset,
  type TicketSettingsResponse,
} from "@/types/tickets";

interface EditableCategory {
  localKey: string;
  id?: string;
  name: string;
  description: string;
  quantity: string;
  registeredCount: number;
}

interface TicketManagerProps {
  eventId: string;
  eventName: string;
  eventStartTime: string;
  eventStatus: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  totalEventRegistrations: number;
  initialSettings: TicketSettingsResponse;
}

const emptySubscribe = () => () => {};

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function localInputToIso(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function makeLocalKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `cat_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `cat_${Math.random().toString(36).slice(2, 10)}`;
}

function mapCategoriesFromResponse(
  settings: TicketSettingsResponse
): EditableCategory[] {
  return settings.ticketCategories.map((cat) => ({
    localKey: cat.id,
    id: cat.id,
    name: cat.name,
    description: cat.description ?? "",
    quantity: String(cat.quantity),
    registeredCount: cat.registeredCount,
  }));
}

function serializeCategoryDrafts(categories: EditableCategory[]): string {
  return JSON.stringify(
    categories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      quantity: c.quantity,
    }))
  );
}

function getAvailabilityBadgeMeta(availability: RegistrationAvailability): {
  label: string;
  className: string;
} {
  if (availability.isRegistrationOpen) {
    return {
      label: "Open",
      className:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    };
  }

  switch (availability.closedReason) {
    case "NOT_STARTED":
      return {
        label: "Scheduled",
        className:
          "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
      };
    case "ENDED":
      return {
        label: "Ended",
        className:
          "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
      };
    case "EVENT_FULL":
    case "ALL_CATEGORIES_FULL":
      return {
        label: "Full",
        className:
          "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-400",
      };
    default:
      return {
        label: "Closed",
        className: "border-border bg-secondary text-secondary-foreground",
      };
  }
}

export function TicketManager({
  eventId,
  eventName,
  eventStartTime,
  eventStatus,
  totalEventRegistrations,
  initialSettings,
}: TicketManagerProps) {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [savedSettings, setSavedSettings] =
    useState<TicketSettingsResponse>(initialSettings);

  const [maxRegistrationsInput, setMaxRegistrationsInput] = useState<string>(
    initialSettings.maxRegistrations !== null
      ? String(initialSettings.maxRegistrations)
      : ""
  );
  const [startDateOverride, setStartDateOverride] = useState<string | null>(
    null
  );
  const [endDateOverride, setEndDateOverride] = useState<string | null>(null);

  const [categories, setCategories] = useState<EditableCategory[]>(() =>
    mapCategoriesFromResponse(initialSettings)
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savedStartLocal = isClient
    ? toLocalDateTimeInput(savedSettings.registrationStartDate)
    : "";
  const savedEndLocal = isClient
    ? toLocalDateTimeInput(savedSettings.registrationEndDate)
    : "";
  const eventStartLocal = isClient ? toLocalDateTimeInput(eventStartTime) : "";
  const formattedEventStart = useMemo(() => {
    if (!isClient) return null;
    const parsed = new Date(eventStartTime);
    if (!Number.isFinite(parsed.getTime())) return null;
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed);
  }, [isClient, eventStartTime]);

  const startDateInput =
    startDateOverride !== null ? startDateOverride : savedStartLocal;
  const endDateInput =
    endDateOverride !== null ? endDateOverride : savedEndLocal;

  const hasUnsavedChanges = useMemo(() => {
    const savedMaxStr =
      savedSettings.maxRegistrations !== null
        ? String(savedSettings.maxRegistrations)
        : "";
    if (maxRegistrationsInput !== savedMaxStr) return true;
    if (startDateOverride !== null && startDateOverride !== savedStartLocal) {
      return true;
    }
    if (endDateOverride !== null && endDateOverride !== savedEndLocal) {
      return true;
    }
    return (
      serializeCategoryDrafts(categories) !==
      serializeCategoryDrafts(mapCategoriesFromResponse(savedSettings))
    );
  }, [
    savedSettings,
    maxRegistrationsInput,
    startDateOverride,
    endDateOverride,
    savedStartLocal,
    savedEndLocal,
    categories,
  ]);

  const liveAvailability = useMemo(() => {
    const parsedMax =
      maxRegistrationsInput.trim() === ""
        ? null
        : Number.parseInt(maxRegistrationsInput, 10);
    const validMax =
      parsedMax !== null && Number.isFinite(parsedMax) && parsedMax > 0
        ? parsedMax
        : null;

    const effectiveStartIso =
      startDateOverride !== null
        ? localInputToIso(startDateOverride)
        : savedSettings.registrationStartDate;
    const effectiveEndIso =
      endDateOverride !== null
        ? localInputToIso(endDateOverride)
        : savedSettings.registrationEndDate;

    return computeRegistrationAvailability({
      status: eventStatus,
      maxRegistrations: validMax,
      registrationStartDate: effectiveStartIso,
      registrationEndDate: effectiveEndIso,
      totalRegistrations: totalEventRegistrations,
      ticketCategories: categories.map((cat, idx) => {
        const qty = Number.parseInt(cat.quantity, 10);
        return {
          id: cat.localKey,
          name: cat.name || "Untitled",
          description: cat.description || null,
          quantity: Number.isFinite(qty) && qty > 0 ? qty : 0,
          order: idx,
          registeredCount: cat.registeredCount,
        };
      }),
    });
  }, [
    eventStatus,
    maxRegistrationsInput,
    startDateOverride,
    endDateOverride,
    savedSettings.registrationStartDate,
    savedSettings.registrationEndDate,
    totalEventRegistrations,
    categories,
  ]);

  const statusMeta = getAvailabilityBadgeMeta(liveAvailability);

  const totalAllocatedCategorySeats = useMemo(
    () =>
      categories.reduce((sum, cat) => {
        const qty = Number.parseInt(cat.quantity, 10);
        return sum + (Number.isFinite(qty) && qty > 0 ? qty : 0);
      }, 0),
    [categories]
  );

  const parsedMaxLimit =
    maxRegistrationsInput.trim() === ""
      ? null
      : Number.parseInt(maxRegistrationsInput, 10);
  const exceedsMaxLimit =
    parsedMaxLimit !== null &&
    Number.isFinite(parsedMaxLimit) &&
    parsedMaxLimit > 0 &&
    categories.length > 0 &&
    totalAllocatedCategorySeats > parsedMaxLimit;

  const windowValidationError = useMemo(() => {
    const startIso =
      startDateOverride !== null
        ? localInputToIso(startDateOverride)
        : savedSettings.registrationStartDate;
    const endIso =
      endDateOverride !== null
        ? localInputToIso(endDateOverride)
        : savedSettings.registrationEndDate;
    const eventDate = new Date(eventStartTime);
    if (!Number.isFinite(eventDate.getTime())) return null;
    return validateRegistrationWindowAgainstEvent(
      startIso ? new Date(startIso) : null,
      endIso ? new Date(endIso) : null,
      eventDate
    );
  }, [
    startDateOverride,
    endDateOverride,
    savedSettings.registrationStartDate,
    savedSettings.registrationEndDate,
    eventStartTime,
  ]);

  function addPresetCategory(preset: TicketCategoryPreset) {
    setError(null);
    const exists = categories.some(
      (c) => c.name.trim().toLowerCase() === preset.name.toLowerCase()
    );
    if (exists) {
      toast.info(`"${preset.name}" category is already added.`);
      return;
    }

    setCategories((prev) => [
      ...prev,
      {
        localKey: makeLocalKey(),
        name: preset.name,
        description: preset.description,
        quantity: String(preset.quantity),
        registeredCount: 0,
      },
    ]);
    toast.success(`Added "${preset.name}" ticket tier`);
  }

  function addCustomCategory() {
    setError(null);
    let idx = categories.length + 1;
    let candidate = `Ticket Tier ${idx}`;
    while (
      categories.some(
        (c) => c.name.trim().toLowerCase() === candidate.toLowerCase()
      )
    ) {
      idx += 1;
      candidate = `Ticket Tier ${idx}`;
    }

    setCategories((prev) => [
      ...prev,
      {
        localKey: makeLocalKey(),
        name: candidate,
        description: "",
        quantity: "50",
        registeredCount: 0,
      },
    ]);
  }

  function moveCategory(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    setCategories((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function removeCategory(localKey: string) {
    setError(null);
    setCategories((prev) => prev.filter((c) => c.localKey !== localKey));
  }

  function updateCategory(localKey: string, patch: Partial<EditableCategory>) {
    setError(null);
    setCategories((prev) =>
      prev.map((c) => (c.localKey === localKey ? { ...c, ...patch } : c))
    );
  }

  async function handleSave() {
    if (isSaving) return;
    setError(null);

    let maxRegistrations: number | null = null;
    if (maxRegistrationsInput.trim() !== "") {
      const parsed = Number(maxRegistrationsInput.trim());
      if (!Number.isInteger(parsed) || parsed < 1) {
        const msg = "Maximum registration limit must be a positive whole number.";
        setError(msg);
        toast.error(msg);
        return;
      }
      maxRegistrations = parsed;
    }

    const startIso =
      startDateOverride !== null
        ? localInputToIso(startDateOverride)
        : savedSettings.registrationStartDate;
    const endIso =
      endDateOverride !== null
        ? localInputToIso(endDateOverride)
        : savedSettings.registrationEndDate;

    if (startDateInput.trim() !== "" && !startIso) {
      const msg = "Please enter a valid registration start date and time.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (endDateInput.trim() !== "" && !endIso) {
      const msg = "Please enter a valid registration end date and time.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const mappedCategories = categories.map((cat, index) => ({
      id: cat.id,
      name: cat.name.trim(),
      description: cat.description.trim() || null,
      quantity: Number(cat.quantity),
      order: index,
    }));

    const validation = ticketsConfigPayloadSchema.safeParse({
      maxRegistrations,
      registrationStartDate: startIso,
      registrationEndDate: endIso,
      ticketCategories: mappedCategories,
    });

    if (!validation.success) {
      const message =
        validation.error.issues[0]?.message ??
        "Please fix the invalid ticket or capacity fields.";
      setError(message);
      toast.error(message);
      return;
    }

    const windowErr = validateRegistrationWindowAgainstEvent(
      validation.data.registrationStartDate,
      validation.data.registrationEndDate,
      new Date(eventStartTime)
    );
    if (windowErr) {
      setError(windowErr.message);
      toast.error(windowErr.message);
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/events/${eventId}/tickets`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxRegistrations,
          registrationStartDate: startIso,
          registrationEndDate: endIso,
          ticketCategories: mappedCategories,
        }),
      });

      const payload = (await response.json()) as Partial<TicketSettingsResponse> & {
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };

      if (!response.ok || !payload.ticketCategories) {
        const message =
          payload.issues?.[0]?.message ??
          payload.error ??
          "Failed to save ticket and capacity settings.";
        setError(message);
        toast.error(message);
        return;
      }

      const nextSaved: TicketSettingsResponse = {
        maxRegistrations: payload.maxRegistrations ?? null,
        registrationStartDate: payload.registrationStartDate ?? null,
        registrationEndDate: payload.registrationEndDate ?? null,
        ticketCategories: payload.ticketCategories,
        availability: payload.availability ?? liveAvailability,
      };

      setSavedSettings(nextSaved);
      setMaxRegistrationsInput(
        nextSaved.maxRegistrations !== null
          ? String(nextSaved.maxRegistrations)
          : ""
      );
      setStartDateOverride(null);
      setEndDateOverride(null);
      setCategories(mapCategoriesFromResponse(nextSaved));

      toast.success("Ticket & capacity settings saved!");
      router.refresh();
    } catch {
      const msg = "Network error while saving ticket settings.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="sticky top-16 z-20 flex flex-col gap-3 rounded-xl border bg-background/95 p-4 shadow-xs backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <Link
            href={`/dashboard/events/${eventId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Event
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
              {eventName} — Tickets &amp; Capacity
            </h2>
            <Badge
              variant="outline"
              className={cn("font-medium", statusMeta.className)}
            >
              {statusMeta.label}
            </Badge>
            {hasUnsavedChanges && (
              <Badge
                variant="outline"
                className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              >
                Unsaved changes
              </Badge>
            )}
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleSave}
          disabled={isSaving}
          className="gap-1.5 self-start sm:self-auto"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="size-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to save ticket settings</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Section 1: Registration Window & Event Limit */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <CalendarClock className="size-3.5" />
                Capacity &amp; Schedule
              </div>
              <CardTitle>Registration Window &amp; Event Limit</CardTitle>
              <CardDescription>
                All tickets are free. Control overall event capacity and when
                attendees can register.
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className={cn("text-xs", statusMeta.className)}
            >
              Status: {statusMeta.label}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="maxRegistrations">
                Maximum Registration Limit{" "}
                <span className="font-normal text-muted-foreground">
                  (Optional)
                </span>
              </Label>
              <Input
                id="maxRegistrations"
                type="number"
                min={Math.max(1, totalEventRegistrations)}
                placeholder="e.g., 250 (leave empty for unlimited)"
                value={maxRegistrationsInput}
                onChange={(e) => {
                  setError(null);
                  setMaxRegistrationsInput(e.target.value);
                }}
                disabled={isSaving}
              />
              <p className="text-xs text-muted-foreground">
                Hard cap across all ticket categories combined.
              </p>
              {exceedsMaxLimit && (
                <p className="text-xs font-medium text-destructive">
                  Total category seats ({totalAllocatedCategorySeats}) cannot
                  exceed this limit ({parsedMaxLimit}).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="regStart">Registration Starts</Label>
                {startDateInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStartDateOverride("");
                    }}
                    className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                    Clear
                  </button>
                )}
              </div>
              <Input
                id="regStart"
                type="datetime-local"
                max={eventStartLocal || undefined}
                aria-invalid={
                  windowValidationError?.field === "registrationStartDate"
                }
                value={startDateInput}
                onChange={(e) => {
                  setError(null);
                  setStartDateOverride(e.target.value);
                }}
                disabled={isSaving}
              />
              {windowValidationError?.field === "registrationStartDate" ? (
                <p className="text-xs font-medium text-destructive">
                  {windowValidationError.message}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Leave blank to open immediately when published.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="regEnd">Registration Ends</Label>
                {endDateInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setEndDateOverride("");
                    }}
                    className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                    Clear
                  </button>
                )}
              </div>
              <Input
                id="regEnd"
                type="datetime-local"
                max={eventStartLocal || undefined}
                aria-invalid={
                  windowValidationError?.field === "registrationEndDate"
                }
                value={endDateInput}
                onChange={(e) => {
                  setError(null);
                  setEndDateOverride(e.target.value);
                }}
                disabled={isSaving}
              />
              {windowValidationError?.field === "registrationEndDate" ? (
                <p className="text-xs font-medium text-destructive">
                  {windowValidationError.message}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {formattedEventStart
                    ? `Must be before the event starts (${formattedEventStart}).`
                    : "Registrations close automatically after this time."}
                </p>
              )}
            </div>
          </div>

          {/* Live Availability Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-medium text-foreground">
              {liveAvailability.isRegistrationOpen ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Lock className="size-4 text-amber-600" />
              )}
              <span>
                {liveAvailability.isRegistrationOpen
                  ? "Registrations are open based on current capacity and dates."
                  : liveAvailability.closedReason === "NOT_STARTED"
                    ? "Scheduled: registrations will open at the configured start time."
                    : liveAvailability.closedReason === "ENDED"
                      ? "Ended: registration deadline has passed."
                      : liveAvailability.closedReason === "EVENT_CANCELLED"
                        ? "Event status is currently cancelled."
                        : liveAvailability.closedReason ===
                            "CLOSED_BY_ORGANIZER"
                          ? "Event status is currently closed."
                          : "Capacity reached: no seats remaining."}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
              {categories.length > 0 && (
                <span>
                  Category Seats:{" "}
                  <strong
                    className={cn(
                      "tabular-nums",
                      exceedsMaxLimit ? "text-destructive" : "text-foreground"
                    )}
                  >
                    {totalAllocatedCategorySeats}
                    {parsedMaxLimit !== null ? ` / ${parsedMaxLimit}` : ""}
                  </strong>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5" />
                Registered:{" "}
                <strong className="text-foreground tabular-nums">
                  {liveAvailability.totalRegistered}
                </strong>
              </span>
              <span>
                Remaining:{" "}
                <strong className="text-foreground tabular-nums">
                  {liveAvailability.totalRemaining === null
                    ? "Unlimited"
                    : liveAvailability.totalRemaining}
                </strong>
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Free Ticket Categories */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Ticket Categories (Free)</CardTitle>
            <CardDescription>
              Offer one or more pass tiers with separate seat quotas.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TICKET_CATEGORY_PRESETS.map((preset) => (
              <Button
                key={preset.name}
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => addPresetCategory(preset)}
                disabled={isSaving}
                className="gap-1 rounded-full px-3"
              >
                <Plus className="size-3" />
                {preset.name}
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addCustomCategory}
              disabled={isSaving}
              className="gap-1.5"
            >
              <Plus className="size-3.5" />
              Add Custom Category
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-5">
          {categories.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
              <Ticket className="mx-auto mb-2 size-6 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                No ticket categories configured yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Click &ldquo;General&rdquo;, &ldquo;Student Pass&rdquo;,
                &ldquo;VIP&rdquo;, or &ldquo;Add Custom Category&rdquo; above to
                create tiered passes with seat quotas.
              </p>
            </div>
          ) : (
            categories.map((cat, index) => {
              const qtyNum = Number.parseInt(cat.quantity, 10);
              const safeQty =
                Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 0;
              const remaining = Math.max(0, safeQty - cat.registeredCount);
              const canDelete = cat.registeredCount === 0;

              return (
                <div
                  key={cat.localKey}
                  className="space-y-4 rounded-xl border bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex size-5 items-center justify-center rounded bg-muted font-mono text-[11px] font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      >
                        Free
                      </Badge>
                      <Badge variant="outline" className="tabular-nums">
                        Registered: {cat.registeredCount} / {safeQty}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "tabular-nums",
                          remaining === 0
                            ? "border-destructive/30 text-destructive"
                            : ""
                        )}
                      >
                        {remaining === 0
                          ? "Sold Out"
                          : `${remaining} remaining`}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Move category up"
                        disabled={index === 0 || isSaving}
                        onClick={() => moveCategory(index, -1)}
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Move category down"
                        disabled={index === categories.length - 1 || isSaving}
                        onClick={() => moveCategory(index, 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Delete category"
                        disabled={!canDelete || isSaving}
                        title={
                          canDelete
                            ? "Remove category"
                            : "Cannot delete category with existing registrations"
                        }
                        onClick={() => removeCategory(cat.localKey)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`cat-name-${cat.localKey}`}
                        className="text-xs"
                      >
                        Category Name *
                      </Label>
                      <Input
                        id={`cat-name-${cat.localKey}`}
                        value={cat.name}
                        placeholder="e.g., General"
                        onChange={(e) =>
                          updateCategory(cat.localKey, { name: e.target.value })
                        }
                        disabled={isSaving}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`cat-qty-${cat.localKey}`}
                        className="text-xs"
                      >
                        Seat Quantity *
                      </Label>
                      <Input
                        id={`cat-qty-${cat.localKey}`}
                        type="number"
                        min={Math.max(1, cat.registeredCount)}
                        value={cat.quantity}
                        onChange={(e) =>
                          updateCategory(cat.localKey, {
                            quantity: e.target.value,
                          })
                        }
                        disabled={isSaving}
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-1">
                      <Label
                        htmlFor={`cat-desc-${cat.localKey}`}
                        className="text-xs"
                      >
                        Description (Optional)
                      </Label>
                      <Input
                        id={`cat-desc-${cat.localKey}`}
                        value={cat.description}
                        placeholder="Who is this pass for?"
                        onChange={(e) =>
                          updateCategory(cat.localKey, {
                            description: e.target.value,
                          })
                        }
                        disabled={isSaving}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
