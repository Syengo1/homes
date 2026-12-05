// src/app/api/oembed/route.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  detectSocialPlatform,
  extractSocialExternalId,
  isAllowedSocialUrl,
  resolveCanonicalTikTokUrl,
} from "@/lib/media/tiktok";

const ingestSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Please enter a valid URL.")
    .refine(
      isAllowedSocialUrl,
      "Supported platforms: TikTok, Instagram Reels, and YouTube Shorts."
    ),
  listingId: z.string().uuid().optional().nullable(),
  isPrimaryTour: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  customTitle: z.string().max(160).optional(),
  customCaption: z.string().max(1000).optional(),
});

interface OEmbedPayload {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
  embed_product_id?: string;
}

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const json = await request.json();
    const parsed = ingestSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation failed.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const {
      url,
      listingId,
      isPrimaryTour,
      isFeatured,
      customTitle,
      customCaption,
    } = parsed.data;

    const platform = detectSocialPlatform(url);
    if (!platform) {
      return NextResponse.json(
        { error: "Unsupported social media URL." },
        { status: 400 }
      );
    }

    const canonicalUrl =
      platform === "tiktok" ? await resolveCanonicalTikTokUrl(url) : url;

    // Fetch oEmbed metadata when available (non-blocking fallback if rate-limited)
    let oembed: OEmbedPayload = {};
    const oembedUrl =
      platform === "tiktok"
        ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(canonicalUrl)}`
        : platform === "youtube"
          ? `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`
          : null;

    if (oembedUrl) {
      try {
        const res = await fetch(oembedUrl, {
          headers: { Accept: "application/json" },
          next: { revalidate: 0 },
          signal: AbortSignal.timeout(9000),
        });
        if (res.ok) {
          oembed = (await res.json()) as OEmbedPayload;
        }
      } catch {
        // Fallback to URL-derived ID below
      }
    }

    const externalId =
      (platform === "tiktok"
        ? oembed.embed_product_id?.match(/^\d+$/)?.[0]
        : null) ?? extractSocialExternalId(platform, canonicalUrl);

    if (!externalId) {
      return NextResponse.json(
        {
          error:
            "Could not extract a video ID. Paste the full post link (e.g. tiktok.com/@_purityhomes/video/...).",
        },
        { status: 422 }
      );
    }

    // Download and permanently cache poster thumbnail in Supabase Storage
    let cachedThumbnailPath: string | null = null;
    const thumbnailSource =
      oembed.thumbnail_url ??
      (platform === "youtube"
        ? `https://i.ytimg.com/vi/${externalId}/hqdefault.jpg`
        : null);

    if (thumbnailSource) {
      try {
        const thumbRes = await fetch(thumbnailSource, {
          signal: AbortSignal.timeout(9000),
        });
        if (thumbRes.ok) {
          const contentType =
            thumbRes.headers.get("content-type")?.split(";")[0].toLowerCase() ??
            "image/jpeg";
          const ext = IMAGE_MIME_TO_EXT[contentType] ?? "jpg";
          const buffer = Buffer.from(await thumbRes.arrayBuffer());
          const storagePath = `thumbnails/${platform}/${externalId}.${ext}`;

          const { error: uploadError } = await supabase.storage
            .from("social-media")
            .upload(storagePath, buffer, {
              contentType: IMAGE_MIME_TO_EXT[contentType]
                ? contentType
                : "image/jpeg",
              upsert: true,
              cacheControl: "31536000",
            });

          if (!uploadError) {
            cachedThumbnailPath = storagePath;
          }
        }
      } catch {
        // Non-blocking
      }
    }

    const rawTitle = (
      customTitle ||
      oembed.title ||
      "Luxury Residence Walkthrough"
    ).trim();
    const cleanTitle =
      rawTitle.length > 140 ? `${rawTitle.slice(0, 137)}...` : rawTitle;

    const { data: post, error: upsertError } = await supabase
      .from("social_posts")
      .upsert(
        {
          platform,
          external_id: externalId,
          source_url: canonicalUrl,
          title: cleanTitle,
          caption: (customCaption || oembed.title || "").trim(),
          ...(cachedThumbnailPath
            ? { cached_thumbnail_path: cachedThumbnailPath }
            : {}),
          is_published: true,
          is_featured: isFeatured,
        },
        { onConflict: "platform,external_id" }
      )
      .select()
      .single();

    if (upsertError || !post) {
      return NextResponse.json(
        { error: upsertError?.message ?? "Failed to save social post." },
        { status: 500 }
      );
    }

    if (listingId) {
      const { error: linkError } = await supabase
        .from("listing_social_links")
        .upsert(
          {
            listing_id: listingId,
            social_post_id: post.id,
            is_primary_tour: isPrimaryTour,
          },
          { onConflict: "listing_id,social_post_id" }
        );

      if (linkError) {
        return NextResponse.json(
          {
            post,
            warning: "Video saved, but failed to link: " + linkError.message,
          },
          { status: 207 }
        );
      }
    }

    revalidatePath("/tours");
    revalidatePath("/listings");
    revalidatePath("/admin/social-hub");
    if (listingId) revalidatePath(`/admin/listings/${listingId}`);

    return NextResponse.json(
      {
        post,
        metadata: {
          platform,
          authorName: oembed.author_name ?? null,
          thumbnailCached: Boolean(cachedThumbnailPath),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}