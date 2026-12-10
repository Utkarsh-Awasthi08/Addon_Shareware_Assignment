"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  FileText,
  Globe,
  ImagePlus,
  Info,
  Loader2,
  MapPin,
  UserCheck,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EVENT_CATEGORIES } from "@/lib/constants/event";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_BANNER_SIZE_BYTES,
  MAX_GALLERY_FILES,
  MAX_LOGO_SIZE_BYTES,
  type AllowedImageMimeType,
} from "@/lib/constants/upload";
import { createEventSchema } from "@/lib/validations/event";
import { cn } from "cn";

export interface EditableEventInitialValues {
  id: string;
  name: string;
  category: string;
  description: string;
  startTimeIso: string;
  endTimeIso: string;
  isOnline: boolean;
  venue: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  galleryUrls?: string[];
  promoVideoUrl: string;
  status?: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  hasCustomLandingPage?: boolean;
}

interface EventFormProps {
  mode?: "create" | "edit";
  initialEvent?: EditableEventInitialValues;
  defaultOrganizerName: string;
  defaultContactEmail: string;
  defaultContactPhone: string;
}

interface CreateEventFormProps {
  defaultOrganizerName: string;
  defaultContactEmail: string;
  defaultContactPhone: string;
}

function formatDateInputValue(iso: string, useLocal: boolean): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const year = useLocal ? d.getFullYear() : d.getUTCFullYear();
  const month = (useLocal ? d.getMonth() : d.getUTCMonth()) + 1;
  const day = useLocal ? d.getDate() : d.getUTCDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatTimeInputValue(iso: string, useLocal: boolean): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const hours = useLocal ? d.getHours() : d.getUTCHours();
  const minutes = useLocal ? d.getMinutes() : d.getUTCMinutes();
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

type EventFieldName =
  | "name"
  | "category"
  | "description"
  | "date"
  | "startTime"
  | "endTime"
  | "venue"
  | "organizerName"
  | "contactEmail"
  | "contactPhone"
  | "promoVideoUrl"
  | "banner"
  | "logo"
  | "gallery";

type FieldErrors = Partial<Record<EventFieldName, string>>;

interface ImageUploadFieldProps {
  id: string;
  label: string;
  helperText: string;
  previewAspectClass: string;
  file: File | null;
  previewUrl: string | null;
  error?: string;
  disabled?: boolean;
  maxSizeBytes: number;
  onSelect: (file: File) => void;
  onRemove: () => void;
  onValidationError: (message: string) => void;
}

function ImageUploadField({
  id,
  label,
  helperText,
  previewAspectClass,
  file,
  previewUrl,
  error,
  disabled,
  maxSizeBytes,
  onSelect,
  onRemove,
  onValidationError,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(chosen.type as AllowedImageMimeType)) {
      onValidationError("Please upload a PNG, JPG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (chosen.size > maxSizeBytes) {
      const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
      onValidationError(`Image file size must be ${maxMb} MB or smaller.`);
      event.target.value = "";
      return;
    }

    onSelect(chosen);
  }

  function handleClear() {
    onRemove();
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}{" "}
        <span className="font-normal text-muted-foreground">(Optional)</span>
      </Label>

      <div className="rounded-xl border border-dashed bg-muted/25 p-4 space-y-3">
        <div
          className={cn(
            "relative flex items-center justify-center overflow-hidden rounded-lg border bg-background",
            previewAspectClass
          )}
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={`${label} preview`}
              className="size-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 px-4 text-center text-muted-foreground">
              <ImagePlus className="size-6" />
              <span className="text-xs">No image selected</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {file
              ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)`
              : helperText}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              {previewUrl ? "Replace" : "Choose image"}
            </Button>
            {previewUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={handleClear}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="size-3.5" />
                Remove
              </Button>
            )}
          </div>
        </div>

        <input
          ref={inputRef}
          id={id}
          name={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleChange}
          disabled={disabled}
        />
      </div>

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

export function CreateEventForm({
  defaultOrganizerName,
  defaultContactEmail,
  defaultContactPhone,
}: CreateEventFormProps) {
  return (
    <EventForm
      mode="create"
      defaultOrganizerName={defaultOrganizerName}
      defaultContactEmail={defaultContactEmail}
      defaultContactPhone={defaultContactPhone}
    />
  );
}

export function EventForm({
  mode = "create",
  initialEvent,
  defaultOrganizerName,
  defaultContactEmail,
  defaultContactPhone,
}: EventFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(initialEvent);

  const [name, setName] = useState(initialEvent?.name ?? "");
  const [category, setCategory] = useState(initialEvent?.category ?? "");
  const [description, setDescription] = useState(
    initialEvent?.description ?? ""
  );
  const [date, setDate] = useState(
    initialEvent ? formatDateInputValue(initialEvent.startTimeIso, false) : ""
  );
  const [startTime, setStartTime] = useState(
    initialEvent
      ? formatTimeInputValue(initialEvent.startTimeIso, false)
      : "10:00"
  );
  const [endTime, setEndTime] = useState(
    initialEvent
      ? formatTimeInputValue(initialEvent.endTimeIso, false)
      : "17:00"
  );
  const [isOnline, setIsOnline] = useState(initialEvent?.isOnline ?? false);
  const [venue, setVenue] = useState(initialEvent?.venue ?? "");
  const [organizerName, setOrganizerName] = useState(
    initialEvent?.organizerName ?? defaultOrganizerName
  );
  const [contactEmail, setContactEmail] = useState(
    initialEvent?.contactEmail ?? defaultContactEmail
  );
  const [contactPhone, setContactPhone] = useState(
    initialEvent?.contactPhone ?? defaultContactPhone
  );
  const [promoVideoUrl, setPromoVideoUrl] = useState(
    initialEvent?.promoVideoUrl ?? ""
  );

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(
    initialEvent?.bannerUrl ?? null
  );
  const [removeExistingBanner, setRemoveExistingBanner] = useState(false);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(
    initialEvent?.logoUrl ?? null
  );
  const [removeExistingLogo, setRemoveExistingLogo] = useState(false);

  const [galleryItems, setGalleryItems] = useState<
    Array<{ id: string; url: string; file?: File; isExisting: boolean }>
  >(() =>
    (initialEvent?.galleryUrls ?? []).map((url, idx) => ({
      id: `existing-${idx}-${url.slice(-10)}`,
      url,
      isExisting: true,
    }))
  );
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scheduleTouchedRef = useRef(false);

  // Align pre-filled UTC schedule strings to the organizer's local timezone after hydration.
  useEffect(() => {
    if (!isEdit || !initialEvent || scheduleTouchedRef.current) return;
    setDate(formatDateInputValue(initialEvent.startTimeIso, true));
    setStartTime(formatTimeInputValue(initialEvent.startTimeIso, true));
    setEndTime(formatTimeInputValue(initialEvent.endTimeIso, true));
  }, [isEdit, initialEvent]);

  useEffect(() => {
    return () => {
      if (bannerPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(bannerPreviewUrl);
      }
    };
  }, [bannerPreviewUrl]);

  useEffect(() => {
    return () => {
      if (logoPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreviewUrl);
      }
    };
  }, [logoPreviewUrl]);

  useEffect(() => {
    return () => {
      galleryItems.forEach((item) => {
        if (item.url.startsWith("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
    };
    // Cleanup any remaining object URLs on unmount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSelectGalleryFiles(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    clearFieldError("gallery");

    if (galleryItems.length + selected.length > MAX_GALLERY_FILES) {
      setFieldErrors((prev) => ({
        ...prev,
        gallery: `You can upload up to ${MAX_GALLERY_FILES} gallery images.`,
      }));
      event.target.value = "";
      return;
    }

    const nextItems: Array<{
      id: string;
      url: string;
      file: File;
      isExisting: boolean;
    }> = [];

    for (const chosen of selected) {
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(chosen.type as AllowedImageMimeType)
      ) {
        setFieldErrors((prev) => ({
          ...prev,
          gallery: "Gallery images must be PNG, JPG, or WebP.",
        }));
        nextItems.forEach((n) => URL.revokeObjectURL(n.url));
        event.target.value = "";
        return;
      }

      if (chosen.size > MAX_BANNER_SIZE_BYTES) {
        const maxMb = Math.round(MAX_BANNER_SIZE_BYTES / (1024 * 1024));
        setFieldErrors((prev) => ({
          ...prev,
          gallery: `Each gallery image must be ${maxMb} MB or smaller.`,
        }));
        nextItems.forEach((n) => URL.revokeObjectURL(n.url));
        event.target.value = "";
        return;
      }

      nextItems.push({
        id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        url: URL.createObjectURL(chosen),
        file: chosen,
        isExisting: false,
      });
    }

    setGalleryItems((prev) => [...prev, ...nextItems]);
    event.target.value = "";
  }

  function handleRemoveGalleryItem(id: string) {
    clearFieldError("gallery");
    setGalleryItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.url.startsWith("blob:")) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function clearFieldError(field: EventFieldName) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSelectBanner(file: File) {
    if (bannerPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreviewUrl);
    }
    clearFieldError("banner");
    setBannerFile(file);
    setRemoveExistingBanner(false);
    setBannerPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveBanner() {
    if (bannerPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreviewUrl);
    }
    clearFieldError("banner");
    setBannerFile(null);
    setBannerPreviewUrl(null);
    if (isEdit && initialEvent?.bannerUrl) {
      setRemoveExistingBanner(true);
    }
  }

  function handleSelectLogo(file: File) {
    if (logoPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreviewUrl);
    }
    clearFieldError("logo");
    setLogoFile(file);
    setRemoveExistingLogo(false);
    setLogoPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveLogo() {
    if (logoPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreviewUrl);
    }
    clearFieldError("logo");
    setLogoFile(null);
    setLogoPreviewUrl(null);
    if (isEdit && initialEvent?.logoUrl) {
      setRemoveExistingLogo(true);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const parsed = createEventSchema.safeParse({
      name,
      category,
      description,
      date,
      startTime,
      endTime,
      timezoneOffsetMinutes,
      isOnline,
      venue,
      organizerName,
      contactEmail,
      contactPhone,
      promoVideoUrl,
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const nextErrors: FieldErrors = {};
      for (const [key, messages] of Object.entries(flattened)) {
        if (messages?.[0]) {
          nextErrors[key as EventFieldName] = messages[0];
        }
      }
      setFieldErrors(nextErrors);
      setServerError("Please review the highlighted fields before continuing.");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", parsed.data.name);
      formData.append("category", parsed.data.category);
      formData.append("description", parsed.data.description);
      formData.append("date", parsed.data.date);
      formData.append("startTime", parsed.data.startTime);
      formData.append("endTime", parsed.data.endTime);
      formData.append(
        "timezoneOffsetMinutes",
        String(parsed.data.timezoneOffsetMinutes)
      );
      formData.append("isOnline", String(parsed.data.isOnline));
      formData.append("venue", parsed.data.venue);
      formData.append("organizerName", parsed.data.organizerName);
      formData.append("contactEmail", parsed.data.contactEmail);
      if (parsed.data.contactPhone) {
        formData.append("contactPhone", parsed.data.contactPhone);
      }
      if (parsed.data.promoVideoUrl) {
        formData.append("promoVideoUrl", parsed.data.promoVideoUrl);
      }
      if (bannerFile) {
        formData.append("banner", bannerFile);
      } else if (isEdit && removeExistingBanner) {
        formData.append("removeBanner", "true");
      }

      if (logoFile) {
        formData.append("logo", logoFile);
      } else if (isEdit && removeExistingLogo) {
        formData.append("removeLogo", "true");
      }

      if (isEdit) {
        const keptExistingUrls = galleryItems
          .filter((item) => item.isExisting)
          .map((item) => item.url);
        formData.append(
          "existingGalleryUrls",
          JSON.stringify(keptExistingUrls)
        );
      }
      galleryItems.forEach((item) => {
        if (item.file) {
          formData.append("gallery", item.file);
        }
      });

      const targetUrl =
        isEdit && initialEvent ? `/api/events/${initialEvent.id}` : "/api/events";
      const response = await fetch(targetUrl, {
        method: isEdit ? "PUT" : "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        event?: { id: string; name: string };
        error?: string;
        fieldErrors?: Record<string, string[] | undefined>;
      };

      if (!response.ok || !data.event) {
        if (data.fieldErrors) {
          const nextErrors: FieldErrors = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) {
              nextErrors[key as EventFieldName] = messages[0];
            }
          }
          setFieldErrors(nextErrors);
        }
        setServerError(
          data.error ??
            (isEdit
              ? "Unable to update event details. Please verify your inputs."
              : "Unable to create event. Please verify your inputs.")
        );
        return;
      }

      toast.success(
        isEdit ? `"${data.event.name}" updated!` : `"${data.event.name}" created!`,
        {
          description: isEdit
            ? "Your event changes have been saved."
            : "Redirecting to your new event workspace.",
        }
      );

      router.push(`/dashboard/events/${data.event.id}`);
      router.refresh();
    } catch {
      setServerError(
        isEdit
          ? "Network error while saving event changes. Please try again."
          : "Network error while creating event. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const cancelHref =
    isEdit && initialEvent
      ? `/dashboard/events/${initialEvent.id}`
      : "/dashboard";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={cancelHref}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {isEdit ? "Back to Event Dashboard" : "Back to Dashboard"}
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            {isEdit ? "Edit Event Details" : "Create New Event"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEdit
              ? "Update your event schedule, venue, contact details, or branding assets."
              : "Fill in your event details below. Events start as a draft so you can customize your landing page and registration form before publishing."}
          </p>
        </div>
      </div>

      {isEdit && initialEvent?.status === "PUBLISHED" && (
        <Alert>
          <Info className="size-4" />
          <AlertTitle>This event is currently published</AlertTitle>
          <AlertDescription>
            Saving changes keeps your public URL active and immediately updates
            the live event schedule, venue, and existing registration ticket
            details.
            {initialEvent.hasCustomLandingPage
              ? " Note: Custom copy or banners saved in the Landing Page Builder stay unchanged unless updated there."
              : ""}
          </AlertDescription>
        </Alert>
      )}

      {serverError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>
            {isEdit ? "Unable to update event" : "Unable to create event"}
          </AlertTitle>
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      {/* Section 1: Basic Information */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <FileText className="size-3.5" />
            Step 1 of 4
          </div>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Core title, category, and overview shown on your event page.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5 pt-5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-1">
            <Label htmlFor="name">
              Event Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="e.g., TechFest 2027"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError("name");
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              disabled={isSubmitting}
            />
            {fieldErrors.name && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-1">
            <Label htmlFor="category">
              Category <span className="text-destructive">*</span>
            </Label>
            <Select
              value={category}
              onValueChange={(value) => {
                setCategory(value ?? "");
                clearFieldError("category");
              }}
              disabled={isSubmitting}
            >
              <SelectTrigger
                id="category"
                className="w-full"
                aria-invalid={Boolean(fieldErrors.category)}
              >
                <SelectValue placeholder="Select event category" />
              </SelectTrigger>
              <SelectContent>
                {EVENT_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.category && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.category}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="description">
                Event Description <span className="text-destructive">*</span>
              </Label>
              <span className="text-xs text-muted-foreground">
                {description.length}/5000
              </span>
            </div>
            <Textarea
              id="description"
              name="description"
              rows={4}
              maxLength={5000}
              placeholder="Describe what attendees can expect, agenda highlights, and who should join..."
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError("description");
              }}
              aria-invalid={Boolean(fieldErrors.description)}
              disabled={isSubmitting}
            />
            {fieldErrors.description && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.description}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Date, Time & Location */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <CalendarDays className="size-3.5" />
            Step 2 of 4
          </div>
          <CardTitle>Date, Time &amp; Location</CardTitle>
          <CardDescription>
            Schedule your event and specify whether it is in-person or online.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="date">
                Event Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="date"
                name="date"
                type="date"
                value={date}
                onChange={(e) => {
                  scheduleTouchedRef.current = true;
                  setDate(e.target.value);
                  clearFieldError("date");
                }}
                aria-invalid={Boolean(fieldErrors.date)}
                disabled={isSubmitting}
              />
              {fieldErrors.date && (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.date}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="startTime">
                Start Time <span className="text-destructive">*</span>
              </Label>
              <Input
                id="startTime"
                name="startTime"
                type="time"
                value={startTime}
                onChange={(e) => {
                  scheduleTouchedRef.current = true;
                  setStartTime(e.target.value);
                  clearFieldError("startTime");
                  clearFieldError("endTime");
                }}
                aria-invalid={Boolean(fieldErrors.startTime)}
                disabled={isSubmitting}
              />
              {fieldErrors.startTime && (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.startTime}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="endTime">
                End Time <span className="text-destructive">*</span>
              </Label>
              <Input
                id="endTime"
                name="endTime"
                type="time"
                value={endTime}
                onChange={(e) => {
                  scheduleTouchedRef.current = true;
                  setEndTime(e.target.value);
                  clearFieldError("endTime");
                }}
                aria-invalid={Boolean(fieldErrors.endTime)}
                disabled={isSubmitting}
              />
              {fieldErrors.endTime && (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.endTime}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border bg-muted/25 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background text-primary">
                {isOnline ? (
                  <Globe className="size-4" />
                ) : (
                  <MapPin className="size-4" />
                )}
              </div>
              <div className="space-y-0.5">
                <Label htmlFor="isOnline" className="text-sm font-medium">
                  Online Event
                </Label>
                <p className="text-xs text-muted-foreground">
                  {isOnline
                    ? "Attendees join virtually via a meeting link or streaming platform."
                    : "Attendees attend in person at a physical venue."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-end sm:self-center">
              <span className="text-xs font-medium text-muted-foreground">
                {isOnline ? "Online" : "Offline"}
              </span>
              <Switch
                id="isOnline"
                checked={isOnline}
                onCheckedChange={(checked) => {
                  setIsOnline(checked);
                  clearFieldError("venue");
                }}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="venue" className="flex items-center gap-1.5">
              {isOnline ? (
                <Globe className="size-3.5 text-muted-foreground" />
              ) : (
                <MapPin className="size-3.5 text-muted-foreground" />
              )}
              {isOnline ? "Meeting / Platform Link or Details" : "Venue Address"}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="venue"
              name="venue"
              placeholder={
                isOnline
                  ? "e.g., https://meet.google.com/abc-defg-hij or Zoom link"
                  : "e.g., Main Auditorium, Block C, IIT Campus, New Delhi"
              }
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                clearFieldError("venue");
              }}
              aria-invalid={Boolean(fieldErrors.venue)}
              disabled={isSubmitting}
            />
            {fieldErrors.venue && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.venue}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Organizer & Contact Details */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <UserCheck className="size-3.5" />
            Step 3 of 4
          </div>
          <CardTitle>Organizer &amp; Contact Details</CardTitle>
          <CardDescription>
            Pre-filled from your organization profile; customize if a specific
            team leads this event.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4 pt-5 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="organizerName">
              Organizer Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="organizerName"
              name="organizerName"
              value={organizerName}
              onChange={(e) => {
                setOrganizerName(e.target.value);
                clearFieldError("organizerName");
              }}
              aria-invalid={Boolean(fieldErrors.organizerName)}
              disabled={isSubmitting}
            />
            {fieldErrors.organizerName && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.organizerName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contactEmail">
              Contact Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="contactEmail"
              name="contactEmail"
              type="email"
              value={contactEmail}
              onChange={(e) => {
                setContactEmail(e.target.value);
                clearFieldError("contactEmail");
              }}
              aria-invalid={Boolean(fieldErrors.contactEmail)}
              disabled={isSubmitting}
            />
            {fieldErrors.contactEmail && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.contactEmail}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contactPhone">
              Contact Phone{" "}
              <span className="font-normal text-muted-foreground">
                (Optional)
              </span>
            </Label>
            <Input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              placeholder="+91 98765 43210"
              value={contactPhone}
              onChange={(e) => {
                setContactPhone(e.target.value);
                clearFieldError("contactPhone");
              }}
              aria-invalid={Boolean(fieldErrors.contactPhone)}
              disabled={isSubmitting}
            />
            {fieldErrors.contactPhone && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.contactPhone}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Section 4: Media Uploads */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <ImagePlus className="size-3.5" />
            Step 4 of 4
          </div>
          <CardTitle>Media &amp; Branding</CardTitle>
          <CardDescription>
            Upload a hero banner and event emblem for your public landing page.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ImageUploadField
                id="banner"
                label="Event Banner"
                helperText="Recommended 1200×630 (16:9). PNG, JPG, or WebP up to 5 MB."
                previewAspectClass="aspect-[16/7] w-full"
                file={bannerFile}
                previewUrl={bannerPreviewUrl}
                error={fieldErrors.banner}
                disabled={isSubmitting}
                maxSizeBytes={MAX_BANNER_SIZE_BYTES}
                onSelect={handleSelectBanner}
                onRemove={handleRemoveBanner}
                onValidationError={(msg) =>
                  setFieldErrors((prev) => ({ ...prev, banner: msg }))
                }
              />
            </div>

            <div className="lg:col-span-1">
              <ImageUploadField
                id="logo"
                label="Event Logo"
                helperText="Square emblem. PNG, JPG, or WebP up to 2 MB."
                previewAspectClass="aspect-square w-36 mx-auto sm:mx-0"
                file={logoFile}
                previewUrl={logoPreviewUrl}
                error={fieldErrors.logo}
                disabled={isSubmitting}
                maxSizeBytes={MAX_LOGO_SIZE_BYTES}
                onSelect={handleSelectLogo}
                onRemove={handleRemoveLogo}
                onValidationError={(msg) =>
                  setFieldErrors((prev) => ({ ...prev, logo: msg }))
                }
              />
            </div>
          </div>

          {/* Multiple Event Gallery Images */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label htmlFor="gallery">
                  Event Gallery Images{" "}
                  <span className="font-normal text-muted-foreground">
                    (Optional · up to {MAX_GALLERY_FILES})
                  </span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  Showcase highlights, past photos, or venue shots on your
                  event page.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  isSubmitting || galleryItems.length >= MAX_GALLERY_FILES
                }
                onClick={() => galleryInputRef.current?.click()}
                className="gap-1.5"
              >
                <ImagePlus className="size-3.5" />
                Add Gallery Photos
              </Button>
            </div>

            <input
              ref={galleryInputRef}
              id="gallery"
              name="gallery"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleSelectGalleryFiles}
              disabled={isSubmitting}
            />

            {galleryItems.length > 0 && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-4">
                {galleryItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="group relative aspect-[4/3] overflow-hidden rounded-lg border bg-background"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={`Gallery preview ${idx + 1}`}
                      className="size-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryItem(item.id)}
                      disabled={isSubmitting}
                      aria-label={`Remove gallery image ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {fieldErrors.gallery && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.gallery}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="promoVideoUrl" className="flex items-center gap-1.5">
              <Video className="size-3.5 text-muted-foreground" />
              Promotional Video URL{" "}
              <span className="font-normal text-muted-foreground">
                (Optional)
              </span>
            </Label>
            <Input
              id="promoVideoUrl"
              name="promoVideoUrl"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={promoVideoUrl}
              onChange={(e) => {
                setPromoVideoUrl(e.target.value);
                clearFieldError("promoVideoUrl");
              }}
              aria-invalid={Boolean(fieldErrors.promoVideoUrl)}
              disabled={isSubmitting}
            />
            {fieldErrors.promoVideoUrl && (
              <p className="text-xs font-medium text-destructive">
                {fieldErrors.promoVideoUrl}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href={cancelHref}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "w-full sm:w-auto"
          )}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full sm:w-auto sm:min-w-44"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {isEdit ? "Saving Changes..." : "Creating Event..."}
            </>
          ) : isEdit ? (
            "Save Changes"
          ) : (
            "Create Event"
          )}
        </Button>
      </div>
    </form>
  );
}
