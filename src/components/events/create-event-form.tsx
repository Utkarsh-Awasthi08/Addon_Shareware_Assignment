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
  MAX_LOGO_SIZE_BYTES,
  type AllowedImageMimeType,
} from "@/lib/constants/upload";
import { createEventSchema } from "@/lib/validations/event";
import { cn } from "cn";

interface CreateEventFormProps {
  defaultOrganizerName: string;
  defaultContactEmail: string;
  defaultContactPhone: string;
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
  | "logo";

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
  const router = useRouter();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("17:00");
  const [isOnline, setIsOnline] = useState(false);
  const [venue, setVenue] = useState("");
  const [organizerName, setOrganizerName] = useState(defaultOrganizerName);
  const [contactEmail, setContactEmail] = useState(defaultContactEmail);
  const [contactPhone, setContactPhone] = useState(defaultContactPhone);
  const [promoVideoUrl, setPromoVideoUrl] = useState("");

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
    };
  }, [bannerPreviewUrl]);

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    };
  }, [logoPreviewUrl]);

  function clearFieldError(field: EventFieldName) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSelectBanner(file: File) {
    if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
    clearFieldError("banner");
    setBannerFile(file);
    setBannerPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveBanner() {
    if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
    clearFieldError("banner");
    setBannerFile(null);
    setBannerPreviewUrl(null);
  }

  function handleSelectLogo(file: File) {
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    clearFieldError("logo");
    setLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveLogo() {
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    clearFieldError("logo");
    setLogoFile(null);
    setLogoPreviewUrl(null);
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
      }
      if (logoFile) {
        formData.append("logo", logoFile);
      }

      const response = await fetch("/api/events", {
        method: "POST",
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
          data.error ?? "Unable to create event. Please verify your inputs."
        );
        return;
      }

      toast.success(`"${data.event.name}" created!`, {
        description: "Redirecting to your new event workspace.",
      });

      router.push(`/dashboard/events/${data.event.id}`);
      router.refresh();
    } catch {
      setServerError("Network error while creating event. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Dashboard
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Create New Event
          </h2>
          <p className="text-sm text-muted-foreground">
            Fill in your event details below. Events start as a draft so you can
            customize your landing page and registration form before publishing.
          </p>
        </div>
      </div>

      {serverError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to create event</AlertTitle>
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
          href="/dashboard"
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
              Creating Event...
            </>
          ) : (
            "Create Event"
          )}
        </Button>
      </div>
    </form>
  );
}
