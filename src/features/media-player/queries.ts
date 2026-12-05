// src/features/media-player/queries.ts
import { createClient } from "@/lib/supabase/server";
import { getPublicStorageUrl } from "@/lib/media/tiktok";
import type {
  LinkedListingSummary,
  ShowroomContactConfig,
  ShowroomReel,
} from "./types";

interface SocialLinkSetting {
  platform?: string;
  handle?: string;
  url?: string;
  active?: boolean;
}

export async function getShowroomData(): Promise<{
  reels: ShowroomReel[];
  contact: ShowroomContactConfig;
}> {
  const supabase = await createClient();

  const [postsRes, settingsRes] = await Promise.all([
    supabase
      .from("social_posts")
      .select(
        `
        id,
        platform,
        external_id,
        source_url,
        title,
        caption,
        cached_thumbnail_path,
        fallback_video_path,
        is_featured,
        listing_social_links (
          is_primary_tour,
          sort_order,
          listings (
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
            bedrooms,
            bathrooms,
            area_sqm,
            status,
            listing_media (
              id,
              storage_path,
              alt_text,
              sort_order,
              is_cover,
              linked_social_post_id
            )
          )
        )
      `
      )
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false }),

    supabase.from("site_settings").select("whatsapp_number, social_links").single(),
  ]);

  const rawPosts = postsRes.data ?? [];

  const reels: ShowroomReel[] = rawPosts.map((post) => {
    const links = Array.isArray(post.listing_social_links)
      ? post.listing_social_links
      : [];

    const linkedListings: LinkedListingSummary[] = links
      .filter((link) => {
        const listing = Array.isArray(link.listings)
          ? link.listings[0]
          : link.listings;
        return listing && listing.status === "published";
      })
      .sort((a, b) => Number(b.is_primary_tour) - Number(a.is_primary_tour))
      .map((link) => {
        const listing = Array.isArray(link.listings)
          ? link.listings[0]
          : link.listings!;

        const mediaRows = Array.isArray(listing.listing_media)
          ? [...listing.listing_media].sort((a, b) => {
              if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
              return a.sort_order - b.sort_order;
            })
          : [];

        return {
          id: listing.id,
          slug: listing.slug,
          title: listing.title,
          headline: listing.headline,
          category: listing.category,
          propertyType: listing.property_type,
          price: listing.price,
          currency: listing.currency,
          priceOnRequest: listing.price_on_request,
          locationLabel: listing.location_label,
          bedrooms: listing.bedrooms,
          bathrooms: listing.bathrooms,
          areaSqm: listing.area_sqm,
          isPrimaryTour: link.is_primary_tour,
          photos: mediaRows
            .map((m) => {
              const url = getPublicStorageUrl("listing-media", m.storage_path);
              if (!url) return null;
              return {
                id: m.id,
                url,
                altText: m.alt_text || listing.title,
                isCover: m.is_cover,
                isLinkedToCurrentReel: m.linked_social_post_id === post.id,
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null)
            .slice(0, 4),
        };
      });

    return {
      id: post.id,
      platform: post.platform,
      externalId: post.external_id,
      sourceUrl: post.source_url,
      title: post.title || "Luxury Residence Tour",
      caption: post.caption || "",
      posterUrl: getPublicStorageUrl("social-media", post.cached_thumbnail_path),
      fallbackVideoUrl: getPublicStorageUrl("social-media", post.fallback_video_path),
      isFeatured: post.is_featured,
      linkedListings,
    };
  });

  const socialLinks = Array.isArray(settingsRes.data?.social_links)
    ? (settingsRes.data.social_links as SocialLinkSetting[])
    : [];

  const tiktokEntry = socialLinks.find((item) => item.platform === "tiktok");

  return {
    reels,
    contact: {
      whatsappNumber: settingsRes.data?.whatsapp_number ?? null,
      tiktokProfileUrl:
        tiktokEntry?.url ?? "https://www.tiktok.com/@_purityhomes?lang=en",
      tiktokHandle: tiktokEntry?.handle ?? "@_purityhomes",
    },
  };
}