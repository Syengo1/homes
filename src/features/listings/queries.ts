import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getPublicStorageUrl } from "@/lib/media/tiktok";
import { formatSpecKey } from "@/lib/format";
import type { PublicListingCardItem, PublicListingDetail } from "./types";

function parseHighlights(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseSpecs(raw: unknown): Array<{ label: string; value: string }> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  return Object.entries(raw as Record<string, unknown>)
    .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== "")
    .map(([key, val]) => ({
      label: formatSpecKey(key),
      value:
        typeof val === "number" ? val.toLocaleString() : String(val).trim(),
    }));
}

export const getPublishedListings = cache(
  async (): Promise<PublicListingCardItem[]> => {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("listings")
      .select(
        `
        id,
        slug,
        title,
        category,
        property_type,
        price,
        currency,
        price_on_request,
        location_label,
        bedrooms,
        bathrooms,
        area_sqm,
        is_featured,
        listing_media ( storage_path, is_cover, sort_order ),
        listing_social_links (
          is_primary_tour,
          social_posts ( id, is_published )
        )
      `
      )
      .eq("status", "published")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[getPublishedListings] Query error:", error.message);
      return [];
    }

    return (data ?? []).map((row) => {
      const media = Array.isArray(row.listing_media) ? row.listing_media : [];
      const cover =
        media.find((m) => m.is_cover) ??
        [...media].sort((a, b) => a.sort_order - b.sort_order)[0];

      const links = Array.isArray(row.listing_social_links)
        ? row.listing_social_links
        : [];

      const activeLinks = links.filter((link) => {
        const post = Array.isArray(link.social_posts)
          ? link.social_posts[0]
          : link.social_posts;
        return Boolean(post?.is_published);
      });

      const primaryLink =
        activeLinks.find((l) => l.is_primary_tour) ?? activeLinks[0];
      const primaryPost = primaryLink
        ? Array.isArray(primaryLink.social_posts)
          ? primaryLink.social_posts[0]
          : primaryLink.social_posts
        : null;

      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        category: row.category,
        propertyType: row.property_type,
        price: row.price,
        currency: row.currency,
        priceOnRequest: row.price_on_request,
        locationLabel: row.location_label,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        areaSqm: row.area_sqm,
        isFeatured: row.is_featured,
        coverUrl: getPublicStorageUrl("listing-media", cover?.storage_path),
        photoCount: media.length,
        primaryReelId: primaryPost?.id ?? null,
        reelCount: activeLinks.length,
      };
    });
  }
);

export const getPublishedListingBySlug = cache(
  async (slug: string): Promise<PublicListingDetail | null> => {
    const supabase = await createClient();

    const [listingRes, settingsRes] = await Promise.all([
      supabase
        .from("listings")
        .select(
          `
          id,
          slug,
          title,
          headline,
          category,
          property_type,
          price,
          currency,
          price_on_request,
          location_label,
          neighborhood,
          city,
          bedrooms,
          bathrooms,
          area_sqm,
          plot_size_label,
          description,
          highlights,
          specs,
          is_featured,
          listing_media (
            id,
            storage_path,
            alt_text,
            caption,
            sort_order,
            is_cover,
            linked_social_post_id
          ),
          listing_social_links (
            is_primary_tour,
            social_posts (
              id,
              platform,
              external_id,
              source_url,
              title,
              cached_thumbnail_path,
              is_published
            )
          )
        `
        )
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle(),

      supabase.from("site_settings").select("whatsapp_number").maybeSingle(),
    ]);

    if (listingRes.error) {
      console.error(
        "[getPublishedListingBySlug] Query error:",
        listingRes.error.message
      );
      return null;
    }

    const row = listingRes.data;
    if (!row) return null;

    const mediaRows = Array.isArray(row.listing_media)
      ? [...row.listing_media].sort((a, b) => {
          if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
          return a.sort_order - b.sort_order;
        })
      : [];

    const photos = mediaRows
      .map((m) => {
        const url = getPublicStorageUrl("listing-media", m.storage_path);
        if (!url) return null;
        return {
          id: m.id,
          url,
          altText: m.alt_text || row.title,
          caption: m.caption ?? null,
          isCover: m.is_cover,
          linkedSocialPostId: m.linked_social_post_id,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const links = Array.isArray(row.listing_social_links)
      ? row.listing_social_links
      : [];

    const reels = links
      .map((link) => {
        const post = Array.isArray(link.social_posts)
          ? link.social_posts[0]
          : link.social_posts;
        if (!post || !post.is_published) return null;
        return {
          id: post.id,
          platform: post.platform,
          externalId: post.external_id,
          sourceUrl: post.source_url,
          title: post.title || `${row.title} Tour`,
          posterUrl: getPublicStorageUrl(
            "social-media",
            post.cached_thumbnail_path
          ),
          isPrimaryTour: link.is_primary_tour,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => Number(b.isPrimaryTour) - Number(a.isPrimaryTour));

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      headline: row.headline,
      category: row.category,
      propertyType: row.property_type,
      price: row.price,
      currency: row.currency,
      priceOnRequest: row.price_on_request,
      locationLabel: row.location_label,
      neighborhood: row.neighborhood,
      city: row.city,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      areaSqm: row.area_sqm,
      plotSizeLabel: row.plot_size_label,
      description: row.description,
      highlights: parseHighlights(row.highlights),
      specs: parseSpecs(row.specs),
      isFeatured: row.is_featured,
      coverUrl: photos[0]?.url ?? null,
      photoCount: photos.length,
      primaryReelId: reels[0]?.id ?? null,
      reelCount: reels.length,
      photos,
      reels,
      whatsappNumber: settingsRes.data?.whatsapp_number ?? null,
    };
  }
);