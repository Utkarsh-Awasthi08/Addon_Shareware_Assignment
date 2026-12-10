"use client";

import { useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Lock,
  Ticket,
  Users,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { validateRegistrationForm } from "@/lib/validateRegistrationForm";
import { cn } from "cn";
import type { FormFieldConfig, RegistrationFormData } from "@/types/form";
import type { RegistrationAvailability } from "@/types/tickets";

interface DynamicRegistrationFormProps {
  fields: FormFieldConfig[];
  availability?: RegistrationAvailability | null;
  onSubmit?: (
    data: RegistrationFormData,
    ticketCategoryId?: string
  ) => Promise<void> | void;
  isPreview?: boolean;
  submitLabel?: string;
  primaryColor?: string;
  primaryTextColor?: string;
  isDarkSurface?: boolean;
  headerSlot?: React.ReactNode;
}

function formatWindowDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function ClosedRegistrationNotice({
  availability,
  isDarkSurface,
}: {
  availability: RegistrationAvailability;
  isDarkSurface: boolean;
}) {
  const reason = availability.closedReason;

  let title = "Registrations have closed";
  let description =
    "Registration for this event is no longer accepting submissions.";
  let icon = <Lock className="size-5" />;

  if (reason === "NOT_STARTED" && availability.registrationStartDate) {
    title = "Registrations opening soon";
    description = `Registrations open on ${formatWindowDate(availability.registrationStartDate)}.`;
    icon = <CalendarClock className="size-5" />;
  } else if (reason === "EVENT_FULL" || reason === "ALL_CATEGORIES_FULL") {
    title = "All seats are filled — registrations are closed";
    description =
      "This event has reached full capacity and is no longer accepting new registrations.";
    icon = <Users className="size-5" />;
  } else if (reason === "EVENT_CANCELLED") {
    title = "This event has been cancelled";
    description =
      "The organizer has cancelled this event and disabled registrations.";
    icon = <AlertCircle className="size-5 text-destructive" />;
  } else if (reason === "CLOSED_BY_ORGANIZER") {
    title = "Registrations have closed";
    description = "The organizer has closed registrations for this event.";
    icon = <Lock className="size-5" />;
  }

  return (
    <div
      className={cn(
        "space-y-4 rounded-xl border border-dashed bg-muted/30 p-6 text-center",
        isDarkSurface && "dark text-foreground"
      )}
    >
      <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground" suppressHydrationWarning>
          {description}
        </p>
      </div>

      {availability.categories.length > 0 && (
        <div className="grid gap-2 pt-2 text-left sm:grid-cols-2">
          {availability.categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 rounded-lg border bg-background/60 px-3 py-2 text-xs opacity-75"
            >
              <span className="truncate font-medium text-foreground">
                {cat.name}
              </span>
              <Badge variant="outline" className="shrink-0">
                {cat.isSoldOut ? "Sold Out" : `${cat.remainingSeats} left`}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DynamicRegistrationForm({
  fields,
  availability = null,
  onSubmit,
  isPreview = false,
  submitLabel = "Submit Registration",
  primaryColor,
  primaryTextColor,
  isDarkSurface = false,
  headerSlot,
}: DynamicRegistrationFormProps) {
  const orderedFields = [...fields].sort((a, b) => a.order - b.order);
  const categories = availability?.categories ?? [];
  const hasCategories = categories.length > 0;

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    const firstOpen = categories.find((c) => !c.isSoldOut);
    return firstOpen?.id ?? "";
  });
  const [ticketError, setTicketError] = useState<string | null>(null);

  const [values, setValues] = useState<RegistrationFormData>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPassed, setPreviewPassed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const resolvedSelectedCategoryId = categories.some(
    (c) => c.id === selectedCategoryId && !c.isSoldOut
  )
    ? selectedCategoryId
    : (categories.find((c) => !c.isSoldOut)?.id ?? "");

  function setFieldValue(name: string, value: string | string[]) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setPreviewPassed(false);
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function toggleCheckboxOption(name: string, option: string, checked: boolean) {
    const current = Array.isArray(values[name]) ? (values[name] as string[]) : [];
    const next = checked
      ? Array.from(new Set([...current, option]))
      : current.filter((item) => item !== option);
    setFieldValue(name, next);
  }

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setPreviewPassed(false);
    setTicketError(null);

    if (hasCategories) {
      const chosen = categories.find(
        (c) => c.id === resolvedSelectedCategoryId && !c.isSoldOut
      );
      if (!chosen) {
        setTicketError("Please select an available ticket category.");
        return;
      }
    }

    const validation = validateRegistrationForm(orderedFields, values);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});

    if (isPreview || !onSubmit) {
      setPreviewPassed(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(
        validation.sanitizedData,
        hasCategories ? resolvedSelectedCategoryId : undefined
      );
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "fieldErrors" in error &&
        error.fieldErrors &&
        typeof error.fieldErrors === "object"
      ) {
        setErrors(error.fieldErrors as Record<string, string>);
      }
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to submit registration. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (availability && !availability.isRegistrationOpen) {
    return (
      <div className={cn("space-y-4", isDarkSurface && "dark text-foreground")}>
        {headerSlot}
        <ClosedRegistrationNotice
          availability={availability}
          isDarkSurface={isDarkSurface}
        />
      </div>
    );
  }

  if (orderedFields.length === 0) {
    return (
      <div
        className={cn(
          "rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground",
          isDarkSurface && "dark"
        )}
      >
        No registration fields configured yet.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className={cn("space-y-5", isDarkSurface && "dark text-foreground")}
    >
      {headerSlot}

      {availability &&
        (availability.totalRemaining !== null ||
          availability.registrationEndDate) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
            {availability.totalRemaining !== null && (
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Users className="size-3.5 text-muted-foreground" />
                <span className="tabular-nums">
                  {availability.totalRemaining}
                </span>{" "}
                {availability.totalRemaining === 1 ? "seat" : "seats"} remaining
              </span>
            )}
            {availability.registrationEndDate && (
              <span
                className="inline-flex items-center gap-1.5"
                suppressHydrationWarning
              >
                <CalendarClock className="size-3.5" />
                Closes {formatWindowDate(availability.registrationEndDate)}
              </span>
            )}
          </div>
        )}

      {/* Free Ticket Category Selector */}
      {hasCategories && (
        <div className="space-y-2.5">
          <Label className="flex items-center gap-1.5 text-sm font-semibold">
            <Ticket className="size-4" />
            Select Ticket Category <span className="text-destructive">*</span>
          </Label>

          <RadioGroup
            value={resolvedSelectedCategoryId}
            onValueChange={(val) => {
              if (typeof val === "string") {
                setSelectedCategoryId(val);
                setTicketError(null);
              }
            }}
            disabled={isSubmitting}
            className="grid gap-2.5 sm:grid-cols-2"
          >
            {categories.map((cat) => {
              const selected =
                !cat.isSoldOut && resolvedSelectedCategoryId === cat.id;
              const optionId = `ticket-cat-${cat.id}`;

              return (
                <label
                  key={cat.id}
                  htmlFor={optionId}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all",
                    cat.isSoldOut
                      ? "cursor-not-allowed bg-muted/30 opacity-60"
                      : selected
                        ? "border-primary bg-primary/[0.04] ring-2 ring-primary/20"
                        : "hover:bg-muted/30"
                  )}
                >
                  <RadioGroupItem
                    value={cat.id}
                    id={optionId}
                    disabled={cat.isSoldOut || isSubmitting}
                    className="mt-0.5"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-sm font-semibold text-foreground">
                        {cat.name}
                      </span>
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400"
                      >
                        Free
                      </Badge>
                    </div>

                    {cat.description && (
                      <p className="text-xs leading-snug text-muted-foreground">
                        {cat.description}
                      </p>
                    )}

                    <div className="pt-0.5">
                      {cat.isSoldOut ? (
                        <Badge
                          variant="outline"
                          className="border-destructive/30 text-[11px] text-destructive"
                        >
                          Sold Out
                        </Badge>
                      ) : (
                        <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                          {cat.remainingSeats}{" "}
                          {cat.remainingSeats === 1 ? "seat" : "seats"} left
                        </span>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </RadioGroup>

          {ticketError && (
            <p className="text-xs font-medium text-destructive">{ticketError}</p>
          )}
        </div>
      )}

      {submitError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Registration error</AlertTitle>
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      )}

      {previewPassed && (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>Preview validation passed</AlertTitle>
          <AlertDescription>
            All fields passed client-side checks. Live attendee submission
            activates once publishing &amp; registration are enabled.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {orderedFields.map((field) => {
          const inputId = `reg-field-${field.id}`;
          const error = errors[field.name];
          const stringValue =
            typeof values[field.name] === "string"
              ? (values[field.name] as string)
              : "";
          const arrayValue = Array.isArray(values[field.name])
            ? (values[field.name] as string[])
            : [];

          return (
            <div key={field.id} className="space-y-1.5">
              <Label htmlFor={inputId} className="text-sm font-medium">
                {field.label}
                {field.required && (
                  <span className="text-destructive" aria-hidden="true">
                    {" "}
                    *
                  </span>
                )}
              </Label>

              {field.type === "long_text" ? (
                <Textarea
                  id={inputId}
                  name={field.name}
                  rows={3}
                  placeholder={field.placeholder}
                  value={stringValue}
                  onChange={(e) => setFieldValue(field.name, e.target.value)}
                  aria-invalid={Boolean(error)}
                  disabled={isSubmitting}
                />
              ) : field.type === "dropdown" ? (
                <Select
                  value={stringValue}
                  onValueChange={(val) => setFieldValue(field.name, val ?? "")}
                  disabled={isSubmitting}
                >
                  <SelectTrigger
                    id={inputId}
                    className="w-full"
                    aria-invalid={Boolean(error)}
                  >
                    <SelectValue
                      placeholder={field.placeholder || "Select an option"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.type === "radio" ? (
                <RadioGroup
                  value={stringValue}
                  onValueChange={(val) =>
                    setFieldValue(field.name, typeof val === "string" ? val : "")
                  }
                  aria-invalid={Boolean(error)}
                  disabled={isSubmitting}
                  className="pt-1"
                >
                  {field.options.map((opt, idx) => {
                    const optId = `${inputId}-opt-${idx}`;
                    return (
                      <div key={opt} className="flex items-center gap-2.5">
                        <RadioGroupItem value={opt} id={optId} />
                        <Label
                          htmlFor={optId}
                          className="cursor-pointer font-normal"
                        >
                          {opt}
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              ) : field.type === "checkbox" ? (
                <div className="space-y-2 pt-1">
                  {field.options.map((opt, idx) => {
                    const optId = `${inputId}-chk-${idx}`;
                    const checked = arrayValue.includes(opt);
                    return (
                      <div key={opt} className="flex items-center gap-2.5">
                        <Checkbox
                          id={optId}
                          checked={checked}
                          onCheckedChange={(nextChecked) =>
                            toggleCheckboxOption(
                              field.name,
                              opt,
                              Boolean(nextChecked)
                            )
                          }
                          aria-invalid={Boolean(error)}
                          disabled={isSubmitting}
                        />
                        <Label
                          htmlFor={optId}
                          className="cursor-pointer font-normal"
                        >
                          {opt}
                        </Label>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Input
                  id={inputId}
                  name={field.name}
                  type={
                    field.type === "email"
                      ? "email"
                      : field.type === "phone"
                        ? "tel"
                        : field.type === "number"
                          ? "number"
                          : field.type === "date"
                            ? "date"
                            : "text"
                  }
                  placeholder={field.placeholder}
                  value={stringValue}
                  onChange={(e) => setFieldValue(field.name, e.target.value)}
                  aria-invalid={Boolean(error)}
                  disabled={isSubmitting}
                />
              )}

              {error && (
                <p className="text-xs font-medium text-destructive">{error}</p>
              )}
            </div>
          );
        })}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="w-full font-semibold"
        style={
          primaryColor
            ? {
                backgroundColor: primaryColor,
                color: primaryTextColor ?? "#ffffff",
              }
            : undefined
        }
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Submitting Registration...
          </>
        ) : isPreview ? (
          `${submitLabel} (Preview Mode)`
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}
