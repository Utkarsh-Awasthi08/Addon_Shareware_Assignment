import { NextResponse, type NextRequest } from "next/server";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_PARTICIPANT_FILE_SIZE_BYTES,
} from "@/lib/constants/upload";
import { getPublicEventBySlug, resolveEventFormFields } from "@/lib/events";
import { storageProvider, StorageValidationError } from "@/lib/storage";

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form-data request." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  const slugEntry = formData.get("eventSlug");
  const eventSlug = typeof slugEntry === "string" ? slugEntry.trim() : "";

  if (!eventSlug) {
    return NextResponse.json(
      { error: "Event slug is required for registration uploads." },
      { status: 400 }
    );
  }

  const publicEvent = await getPublicEventBySlug(eventSlug);
  if (!publicEvent || publicEvent.isTakenDown || publicEvent.status !== "PUBLISHED") {
    return NextResponse.json(
      { error: "This event is not currently accepting registration uploads." },
      { status: 403 }
    );
  }

  const { fields } = resolveEventFormFields(publicEvent);
  const acceptsFileUploads = fields.some((f) => f.type === "file");
  if (!acceptsFileUploads) {
    return NextResponse.json(
      { error: "This event registration form does not have a file upload field." },
      { status: 400 }
    );
  }

  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return NextResponse.json(
      { error: "Please select a PDF, PNG, JPG, or WebP file to upload." },
      { status: 400 }
    );
  }

  try {
    const url = await storageProvider.saveFile(fileEntry, "registrations", {
      maxSizeBytes: MAX_PARTICIPANT_FILE_SIZE_BYTES,
      allowedMimeTypes: ALLOWED_DOCUMENT_MIME_TYPES,
    });

    return NextResponse.json(
      {
        url,
        filename: fileEntry.name,
        size: fileEntry.size,
        type: fileEntry.type,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof StorageValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Public participant file upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload file. Please try again." },
      { status: 500 }
    );
  }
}
