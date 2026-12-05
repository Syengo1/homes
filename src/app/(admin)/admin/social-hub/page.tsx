import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/security";
import { getPublicStorageUrl } from "@/lib/media/tiktok";
import {
  SocialHubClient,
  type AdminListingOption,
  type AdminSocialPostItem,
} from "@/features/admin-social/components/social-hub-client";

export const metadata: Metadata = {
  title: "Social Hub",
};

export default async function AdminSocialHubPage() {
  const { supabase } = await requireAdmin();

  const [postsRes, listingsRes] = await Promise.all([
    supabase
      .from("social_posts")
      .select(
        `
        id,
        external_id,
        source_url,
        title,
        caption,
        cached_thumbnail_path,
        is_published,
        is_featured,
        listing_social_links (
          is_primary_tour,
          listings (
            id,
            title,
            location_label
          )
        )
      `
      )
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false }),

    supabase
      .from("listings")
      .select("id, title, location_label, status")
      .order("created_at", { ascending: false }),
  ]);

  const posts: AdminSocialPostItem[] = (postsRes.data ?? []).map((row) => {
    const links = Array.isArray(row.listing_social_links)
      ? row.listing_social_links
      : [];

    const linkedListings = links
      .map((link) => {
        const listing = Array.isArray(link.listings)
          ? link.listings[0]
          : link.listings;
        if (!listing) return null;
        return {
          id: listing.id,
          title: listing.title,
          locationLabel: listing.location_label,
          isPrimaryTour: link.is_primary_tour,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {
      id: row.id,
      externalId: row.external_id,
      sourceUrl: row.source_url,
      title: row.title || "Property Walkthrough",
      caption: row.caption || "",
      posterUrl: getPublicStorageUrl("social-media", row.cached_thumbnail_path),
      isPublished: row.is_published,
      isFeatured: row.is_featured,
      linkedListings,
    };
  });

  const listings: AdminListingOption[] = (listingsRes.data ?? []).map((l) => ({
    id: l.id,
    title: l.title,
    locationLabel: l.location_label,
    status: l.status,
  }));

  return <SocialHubClient posts={posts} listings={listings} />;
}