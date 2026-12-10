import { NextResponse, type NextRequest } from "next/server";
import { requireApiOrg } from "@/lib/auth";
import {
  MAX_BANNER_SIZE_BYTES,
  MAX_LOGO_SIZE_BYTES,
} from "@/lib/constants/upload";
import { storageProvider, StorageValidationError } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireApiOrg();
  if (errorResponse) {
    return errorResponse;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data request." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "Please attach an image file." },
      { status: 400 }
    );
  }

  const kind = formData.get("kind");
  const maxSizeBytes =
    kind === "banner" ? MAX_BANNER_SIZE_BYTES : MAX_LOGO_SIZE_BYTES;

  try {
    const url = await storageProvider.saveFile(fileEntry, "events", {
      maxSizeBytes,
    });
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    if (error instanceof StorageValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Builder upload error:", error);
    return NextResponse.json(
      { error: "Unable to upload image. Please try again." },
      { status: 500 }
    );
  }
}
