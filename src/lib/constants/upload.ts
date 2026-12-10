export const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_BANNER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_GALLERY_FILES = 8;
export const MAX_PARTICIPANT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_LOGO_MIME_TYPES = ALLOWED_IMAGE_MIME_TYPES;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];
export type AllowedDocumentMimeType =
  (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number];
export type AllowedLogoMimeType = AllowedImageMimeType;
