import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_LOGO_MIME_TYPES,
  MAX_LOGO_SIZE_BYTES,
  type AllowedLogoMimeType,
} from "@/lib/constants/upload";

export type UploadFolder = "logos" | "events";

export class StorageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageValidationError";
  }
}

export interface SaveFileOptions {
  maxSizeBytes?: number;
}

export interface StorageProvider {
  saveFile(
    file: File,
    folder: UploadFolder,
    options?: SaveFileOptions
  ): Promise<string>;
  deleteFile(publicUrl: string): Promise<void>;
}

const MIME_EXTENSION_MAP: Record<AllowedLogoMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function hasValidImageMagicBytes(
  buffer: Buffer,
  mimeType: AllowedLogoMimeType
): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  return false;
}

/**
 * Local filesystem storage provider writing sanitized files under /public/uploads.
 * Swap this implementation for Cloudinary or S3 without modifying route handlers.
 */
class LocalStorageProvider implements StorageProvider {
  private readonly baseUploadDir = path.join(process.cwd(), "public", "uploads");

  async saveFile(
    file: File,
    folder: UploadFolder,
    options?: SaveFileOptions
  ): Promise<string> {
    const maxSizeBytes = options?.maxSizeBytes ?? MAX_LOGO_SIZE_BYTES;

    if (
      !ALLOWED_LOGO_MIME_TYPES.includes(file.type as AllowedLogoMimeType)
    ) {
      throw new StorageValidationError(
        "Unsupported image format. Please upload a PNG, JPG, or WebP image."
      );
    }

    if (file.size === 0) {
      throw new StorageValidationError("Uploaded image file is empty.");
    }

    if (file.size > maxSizeBytes) {
      const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
      throw new StorageValidationError(
        `Image file size must be ${maxMb} MB or smaller.`
      );
    }

    const mimeType = file.type as AllowedLogoMimeType;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (!hasValidImageMagicBytes(buffer, mimeType)) {
      throw new StorageValidationError(
        "File content does not match a valid PNG, JPG, or WebP image."
      );
    }

    const extension = MIME_EXTENSION_MAP[mimeType];
    const filename = `${randomUUID()}.${extension}`;
    const targetDir = path.join(/*turbopackIgnore: true*/ this.baseUploadDir, folder);
    const targetPath = path.join(/*turbopackIgnore: true*/ targetDir, filename);

    await mkdir(targetDir, { recursive: true });
    await writeFile(targetPath, buffer);

    return `/api/uploads/${folder}/${filename}`;
  }

  async deleteFile(publicUrl: string): Promise<void> {
    if (
      !publicUrl.startsWith("/api/uploads/") &&
      !publicUrl.startsWith("/uploads/")
    ) {
      return;
    }

    const relativePath = publicUrl.replace(/^\/(?:api\/)?uploads\//, "");
    const resolvedPath = path.resolve(
      /*turbopackIgnore: true*/ this.baseUploadDir,
      relativePath
    );

    // Ensure deletion stays strictly confined inside /public/uploads
    if (!resolvedPath.startsWith(`${this.baseUploadDir}${path.sep}`)) {
      return;
    }

    try {
      await unlink(resolvedPath);
    } catch {
      // Ignore missing files during best-effort cleanup
    }
  }
}

export const storageProvider: StorageProvider = new LocalStorageProvider();
