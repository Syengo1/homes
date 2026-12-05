// src/lib/media/tiktok.ts
export type SupportedSocialPlatform = "tiktok" | "instagram" | "youtube";

const ALLOWED_TIKTOK_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
]);

const ALLOWED_INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
]);

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
]);

const TIKTOK_ID_REGEX = /\/(?:video|photo)\/(\d{15,22})(?:[/?#]|$)/i;
const INSTAGRAM_ID_REGEX = /\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]{5,32})(?:[/?#]|$)/i;
const YOUTUBE_SHORTS_REGEX = /\/shorts\/([A-Za-z0-9_-]{11})(?:[/?#]|$)/i;

export function detectSocialPlatform(rawUrl: string): SupportedSocialPlatform | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_TIKTOK_HOSTS.has(host)) return "tiktok";
    if (ALLOWED_INSTAGRAM_HOSTS.has(host)) return "instagram";
    if (ALLOWED_YOUTUBE_HOSTS.has(host)) return "youtube";
    return null;
  } catch {
    return null;
  }
}

export function isAllowedSocialUrl(rawUrl: string): boolean {
  return detectSocialPlatform(rawUrl) !== null;
}

export function isAllowedTikTokUrl(rawUrl: string): boolean {
  return detectSocialPlatform(rawUrl) === "tiktok";
}

export function extractTikTokId(url: string): string | null {
  const match = url.match(TIKTOK_ID_REGEX);
  return match?.[1] ?? null;
}

export function extractSocialExternalId(
  platform: SupportedSocialPlatform,
  url: string
): string | null {
  if (platform === "tiktok") return extractTikTokId(url);

  if (platform === "instagram") {
    const match = url.match(INSTAGRAM_ID_REGEX);
    return match?.[1] ?? null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    const shortsMatch = parsed.pathname.match(YOUTUBE_SHORTS_REGEX);
    if (shortsMatch?.[1]) return shortsMatch[1];
    const vParam = parsed.searchParams.get("v");
    return vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam) ? vParam : null;
  } catch {
    return null;
  }
}

/**
 * Resolves vm.tiktok.com / vt.tiktok.com short links safely via GET.
 */
export async function resolveCanonicalTikTokUrl(rawUrl: string): Promise<string> {
  if (!isAllowedTikTokUrl(rawUrl)) {
    throw new Error("URL must belong to an official TikTok domain.");
  }

  const normalized = rawUrl.trim();
  if (extractTikTokId(normalized)) {
    return normalized;
  }

  const response = await fetch(normalized, {
    method: "GET",
    redirect: "follow",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
    signal: AbortSignal.timeout(8000),
  });

  // Discard body immediately—we only need the resolved redirect URL
  await response.body?.cancel();

  const finalUrl = response.url;
  if (!isAllowedTikTokUrl(finalUrl)) {
    throw new Error("Redirect resolved outside official TikTok domains.");
  }

  return finalUrl;
}

export interface TikTokPlayerOptions {
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  controls?: boolean;
  description?: boolean;
  musicInfo?: boolean;
}

export function buildTikTokPlayerUrl(
  videoId: string,
  options: TikTokPlayerOptions = {}
): string {
  const params = new URLSearchParams({
    autoplay: options.autoplay ? "1" : "0",
    loop: options.loop ? "1" : "0",
    controls: options.controls === false ? "0" : "1",
    description: options.description ? "1" : "0",
    music_info: options.musicInfo ? "1" : "0",
    rel: "0",
    native_context_menu: "0",
  });

  if (options.muted) {
    params.set("force_muted", "0");
  }

  return `https://www.tiktok.com/player/v1/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function getPublicStorageUrl(
  bucket: "listing-media" | "social-media",
  storagePath: string | null | undefined
): string | null {
  if (!storagePath) return null;
  if (storagePath.startsWith("http://") || storagePath.startsWith("https://")) {
    return storagePath;
  }

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;

  return `${baseUrl}/storage/v1/object/public/${bucket}/${storagePath.replace(/^\/+/, "")}`;
}