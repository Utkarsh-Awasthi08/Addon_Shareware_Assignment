export type VideoEmbedInfo =
  | { type: "iframe"; provider: "youtube" | "vimeo"; embedUrl: string; sourceUrl: string }
  | { type: "external"; sourceUrl: string };

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,20}$/;
const VIMEO_ID_REGEX = /^\d{4,15}$/;

/**
 * Converts YouTube/Vimeo watch/share links into safe iframe embed URLs.
 * Falls back to external link info for other valid http/https video URLs.
 */
export function getVideoEmbedInfo(rawUrl: string | null | undefined): VideoEmbedInfo | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    const id = segments[0];
    if (id && YOUTUBE_ID_REGEX.test(id)) {
      return {
        type: "iframe",
        provider: "youtube",
        embedUrl: `https://www.youtube.com/embed/${id}`,
        sourceUrl: trimmed,
      };
    }
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    let id: string | null = null;
    if (parsed.pathname === "/watch") {
      id = parsed.searchParams.get("v");
    } else if (
      segments[0] === "embed" ||
      segments[0] === "shorts" ||
      segments[0] === "live"
    ) {
      id = segments[1] ?? null;
    }

    if (id && YOUTUBE_ID_REGEX.test(id)) {
      return {
        type: "iframe",
        provider: "youtube",
        embedUrl: `https://www.youtube.com/embed/${id}`,
        sourceUrl: trimmed,
      };
    }
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const candidate =
      segments[0] === "video" ? segments[1] : segments[segments.length - 1];
    if (candidate && VIMEO_ID_REGEX.test(candidate)) {
      return {
        type: "iframe",
        provider: "vimeo",
        embedUrl: `https://player.vimeo.com/video/${candidate}`,
        sourceUrl: trimmed,
      };
    }
  }

  return {
    type: "external",
    sourceUrl: trimmed,
  };
}
