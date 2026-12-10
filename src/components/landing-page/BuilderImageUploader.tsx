"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_BANNER_SIZE_BYTES,
  MAX_LOGO_SIZE_BYTES,
  type AllowedImageMimeType,
} from "@/lib/constants/upload";
import { cn } from "cn";

interface BuilderImageUploaderProps {
  label: string;
  value: string | null;
  kind: "banner" | "speaker" | "sponsor";
  onChange: (url: string | null) => void;
  previewClassName?: string;
}

export function BuilderImageUploader({
  label,
  value,
  kind,
  onChange,
  previewClassName = "aspect-[16/7] w-full",
}: BuilderImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxSizeBytes =
    kind === "banner" ? MAX_BANNER_SIZE_BYTES : MAX_LOGO_SIZE_BYTES;
  const maxMb = Math.round(maxSizeBytes / (1024 * 1024));

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as AllowedImageMimeType)) {
      const msg = "Please choose a PNG, JPG, or WebP image.";
      setError(msg);
      toast.error(msg);
      event.target.value = "";
      return;
    }

    if (file.size > maxSizeBytes) {
      const msg = `Image must be ${maxMb} MB or smaller.`;
      setError(msg);
      toast.error(msg);
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);

      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        const msg = payload.error ?? "Failed to upload image.";
        setError(msg);
        toast.error(msg);
        return;
      }

      onChange(payload.url);
      toast.success("Image uploaded");
    } catch {
      const msg = "Network error while uploading image.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium">{label}</Label>

      <div className="rounded-lg border border-dashed bg-muted/25 p-3 space-y-2.5">
        <div
          className={cn(
            "relative flex items-center justify-center overflow-hidden rounded-md border bg-background",
            previewClassName
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={label}
              className="size-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-muted-foreground">
              <ImagePlus className="size-5" />
              <span className="text-[11px]">No image</span>
            </div>
          )}

          {isUploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80">
              <Loader2 className="size-5 animate-spin text-primary" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            PNG, JPG, WebP · max {maxMb} MB
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="gap-1"
            >
              <Upload className="size-3" />
              {value ? "Change" : "Upload"}
            </Button>
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={isUploading}
                onClick={() => {
                  setError(null);
                  onChange(null);
                }}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="size-3" />
                Remove
              </Button>
            )}
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleFileSelect}
          disabled={isUploading}
        />
      </div>

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
