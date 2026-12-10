import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const ALLOWED_FOLDERS = new Set(["logos", "events", "registrations"]);
const SAFE_FILENAME_REGEX = /^[0-9a-f-]{36}\.(png|jpg|jpeg|webp|pdf)$/i;

const EXTENSION_CONTENT_TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ folder: string; filename: string }> }
) {
  const { folder, filename } = await context.params;

  if (!ALLOWED_FOLDERS.has(folder) || !SAFE_FILENAME_REGEX.test(filename)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const ext = path.extname(filename).slice(1).toLowerCase();
  const contentType = EXTENSION_CONTENT_TYPE[ext];
  if (!contentType) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const baseDir = path.join(process.cwd(), "public", "uploads");
  const filePath = path.resolve(/*turbopackIgnore: true*/ baseDir, folder, filename);

  if (!filePath.startsWith(`${baseDir}${path.sep}`)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  try {
    const fileBuffer = await readFile(/*turbopackIgnore: true*/ filePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${filename}"`,
        "Content-Length": String(fileBuffer.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}
