// src/lib/media/image-loader.ts
"use client";

import type { ImageLoaderProps } from "next/image";

export default function purityImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  // Let Unsplash's CDN perform responsive resizing & modern format negotiation
  if (src.startsWith("https://images.unsplash.com/")) {
    try {
      const url = new URL(src);
      const origW = Number(url.searchParams.get("w"));
      const origH = Number(url.searchParams.get("h"));

      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality ?? 80));

      if (origW > 0 && origH > 0) {
        url.searchParams.set("h", String(Math.round((origH / origW) * width)));
      }

      return url.toString();
    } catch {
      return src;
    }
  }

  // Supabase Storage WebP uploads and local /public assets are already pre-compressed;
  // fragment keeps the HTTP cache key unified while satisfying Next.js width validation.
  const base = src.split("#")[0];
  return `${base}#w=${width}`;
}