import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

export function slugifyEventName(name: string): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  return normalized || "event";
}

function randomSlugSuffix(): string {
  return randomBytes(2).toString("hex");
}

/**
 * Generates a unique, human-readable slug from the event name.
 * Falls back to appending a short random suffix if the base slug is already taken.
 */
export async function generateUniqueEventSlug(name: string): Promise<string> {
  const baseSlug = slugifyEventName(name);

  const existingBase = await prisma.event.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });

  if (!existingBase) {
    return baseSlug;
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = `${baseSlug}-${randomSlugSuffix()}`;
    const existingCandidate = await prisma.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existingCandidate) {
      return candidate;
    }
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}
