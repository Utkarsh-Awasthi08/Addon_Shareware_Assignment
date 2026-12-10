import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  MAX_BANNER_SIZE_BYTES,
  MAX_GALLERY_FILES,
  MAX_LOGO_SIZE_BYTES,
} from "@/lib/constants/upload";
import { storageProvider, StorageValidationError } from "@/lib/storage";

export interface ParsedEventPayload {
  fields: Record<string, unknown>;
  bannerFile: File | null;
  logoFile: File | null;
  galleryFiles: File[];
  removeBanner: boolean;
  removeLogo: boolean;
  explicitBannerUrl?: string | null;
  explicitLogoUrl?: string | null;
  retainedGalleryUrls?: string[];
  explicitGalleryUrls?: string[];
}

function isSafeMediaUrl(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/api/uploads/") || trimmed.startsWith("/uploads/")) {
    return !trimmed.includes("..");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function parseSafeGalleryUrlArray(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && isSafeMediaUrl(item))
    .slice(0, MAX_GALLERY_FILES);
}

export async function parseEventRequest(
  request: NextRequest
): Promise<ParsedEventPayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const bannerEntry = formData.get("banner");
    const logoEntry = formData.get("logo");
    const offsetRaw = formData.get("timezoneOffsetMinutes");

    const galleryFiles = formData
      .getAll("gallery")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    let retainedGalleryUrls: string[] | undefined;
    const retainedRaw = formData.get("existingGalleryUrls");
    if (typeof retainedRaw === "string" && retainedRaw.trim()) {
      try {
        retainedGalleryUrls = parseSafeGalleryUrlArray(JSON.parse(retainedRaw));
      } catch {
        retainedGalleryUrls = undefined;
      }
    }

    return {
      fields: {
        name: formData.get("name"),
        category: formData.get("category"),
        description: formData.get("description"),
        date: formData.get("date"),
        startTime: formData.get("startTime"),
        endTime: formData.get("endTime"),
        timezoneOffsetMinutes:
          typeof offsetRaw === "string" && offsetRaw.trim() !== ""
            ? Number(offsetRaw)
            : undefined,
        isOnline: formData.get("isOnline") === "true",
        venue: formData.get("venue"),
        organizerName: formData.get("organizerName"),
        contactEmail: formData.get("contactEmail"),
        contactPhone: formData.get("contactPhone") ?? undefined,
        promoVideoUrl: formData.get("promoVideoUrl") ?? undefined,
      },
      bannerFile:
        bannerEntry instanceof File && bannerEntry.size > 0
          ? bannerEntry
          : null,
      logoFile:
        logoEntry instanceof File && logoEntry.size > 0 ? logoEntry : null,
      galleryFiles,
      removeBanner: formData.get("removeBanner") === "true",
      removeLogo: formData.get("removeLogo") === "true",
      retainedGalleryUrls,
    };
  }

  const body = (await request.json()) as Record<string, unknown>;
  const hasBannerUrl = Object.prototype.hasOwnProperty.call(body, "bannerUrl");
  const hasLogoUrl = Object.prototype.hasOwnProperty.call(body, "logoUrl");
  const hasGalleryUrls = Object.prototype.hasOwnProperty.call(
    body,
    "galleryUrls"
  );

  return {
    fields: body,
    bannerFile: null,
    logoFile: null,
    galleryFiles: [],
    removeBanner:
      body.removeBanner === true || (hasBannerUrl && body.bannerUrl === null),
    removeLogo:
      body.removeLogo === true || (hasLogoUrl && body.logoUrl === null),
    explicitBannerUrl:
      hasBannerUrl && isSafeMediaUrl(body.bannerUrl)
        ? typeof body.bannerUrl === "string"
          ? body.bannerUrl.trim() || null
          : null
        : undefined,
    explicitLogoUrl:
      hasLogoUrl && isSafeMediaUrl(body.logoUrl)
        ? typeof body.logoUrl === "string"
          ? body.logoUrl.trim() || null
          : null
        : undefined,
    explicitGalleryUrls: hasGalleryUrls
      ? parseSafeGalleryUrlArray(body.galleryUrls)
      : undefined,
  };
}

export async function processEventMediaUploads(
  bannerFile: File | null,
  logoFile: File | null,
  galleryFiles: File[] = [],
  existingGalleryCount = 0
): Promise<
  | {
      ok: true;
      bannerUrl: string | null;
      logoUrl: string | null;
      galleryUrls: string[];
    }
  | { ok: false; errorResponse: NextResponse }
> {
  if (existingGalleryCount + galleryFiles.length > MAX_GALLERY_FILES) {
    return {
      ok: false,
      errorResponse: NextResponse.json(
        {
          error: `You can attach up to ${MAX_GALLERY_FILES} gallery images per event.`,
          fieldErrors: {
            gallery: [
              `You can attach up to ${MAX_GALLERY_FILES} gallery images per event.`,
            ],
          },
        },
        { status: 400 }
      ),
    };
  }

  let bannerUrl: string | null = null;
  let logoUrl: string | null = null;
  const galleryUrls: string[] = [];

  async function cleanupUploaded() {
    await Promise.allSettled([
      bannerUrl ? storageProvider.deleteFile(bannerUrl) : Promise.resolve(),
      logoUrl ? storageProvider.deleteFile(logoUrl) : Promise.resolve(),
      ...galleryUrls.map((url) => storageProvider.deleteFile(url)),
    ]);
  }

  if (bannerFile) {
    try {
      bannerUrl = await storageProvider.saveFile(bannerFile, "events", {
        maxSizeBytes: MAX_BANNER_SIZE_BYTES,
      });
    } catch (error) {
      if (error instanceof StorageValidationError) {
        return {
          ok: false,
          errorResponse: NextResponse.json(
            {
              error: error.message,
              fieldErrors: { banner: [error.message] },
            },
            { status: 400 }
          ),
        };
      }
      throw error;
    }
  }

  if (logoFile) {
    try {
      logoUrl = await storageProvider.saveFile(logoFile, "events", {
        maxSizeBytes: MAX_LOGO_SIZE_BYTES,
      });
    } catch (error) {
      await cleanupUploaded();
      if (error instanceof StorageValidationError) {
        return {
          ok: false,
          errorResponse: NextResponse.json(
            {
              error: error.message,
              fieldErrors: { logo: [error.message] },
            },
            { status: 400 }
          ),
        };
      }
      throw error;
    }
  }

  for (const file of galleryFiles) {
    try {
      const savedUrl = await storageProvider.saveFile(file, "events", {
        maxSizeBytes: MAX_BANNER_SIZE_BYTES,
      });
      galleryUrls.push(savedUrl);
    } catch (error) {
      await cleanupUploaded();
      if (error instanceof StorageValidationError) {
        return {
          ok: false,
          errorResponse: NextResponse.json(
            {
              error: error.message,
              fieldErrors: { gallery: [error.message] },
            },
            { status: 400 }
          ),
        };
      }
      throw error;
    }
  }

  return { ok: true, bannerUrl, logoUrl, galleryUrls };
}
