import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  MAX_BANNER_SIZE_BYTES,
  MAX_LOGO_SIZE_BYTES,
} from "@/lib/constants/upload";
import { storageProvider, StorageValidationError } from "@/lib/storage";

export interface ParsedEventPayload {
  fields: Record<string, unknown>;
  bannerFile: File | null;
  logoFile: File | null;
  removeBanner: boolean;
  removeLogo: boolean;
  explicitBannerUrl?: string | null;
  explicitLogoUrl?: string | null;
}

function isSafeMediaUrl(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/api/uploads/") || trimmed.startsWith("/uploads/")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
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
      removeBanner: formData.get("removeBanner") === "true",
      removeLogo: formData.get("removeLogo") === "true",
    };
  }

  const body = (await request.json()) as Record<string, unknown>;
  const hasBannerUrl = Object.prototype.hasOwnProperty.call(body, "bannerUrl");
  const hasLogoUrl = Object.prototype.hasOwnProperty.call(body, "logoUrl");

  return {
    fields: body,
    bannerFile: null,
    logoFile: null,
    removeBanner: body.removeBanner === true || (hasBannerUrl && body.bannerUrl === null),
    removeLogo: body.removeLogo === true || (hasLogoUrl && body.logoUrl === null),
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
  };
}

export async function processEventMediaUploads(
  bannerFile: File | null,
  logoFile: File | null
): Promise<
  | { ok: true; bannerUrl: string | null; logoUrl: string | null }
  | { ok: false; errorResponse: NextResponse }
> {
  let bannerUrl: string | null = null;
  let logoUrl: string | null = null;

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
      if (bannerUrl) {
        await storageProvider.deleteFile(bannerUrl);
      }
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

  return { ok: true, bannerUrl, logoUrl };
}
