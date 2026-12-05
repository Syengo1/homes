import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/security";
import { getPublicStorageUrl } from "@/lib/media/tiktok";
import {
  ListingMediaWorkspace,
  type LinkedReelPreview,
} from "@/features/media-upload/components/listing-media-workspace";
import type {
  AdminPhotoItem,
  VisualReelOption,
} from "@/features/media-upload/components/sortable-photo-grid";

export default async function AdminListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [listingRes, mediaRes, reelsRes, linkedRes] = await Promise.all([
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
        location_label,
        neighborhood,
        city,
        price,
        currency,
        price_on_request,
        bedrooms,
        bathrooms,
        area_sqm,
        plot_size_label,
        description,
        status,
        is_featured
      `
      )
      .eq("id", id)
      .single(),

    supabase
      .from("listing_media")
      .select(
        "id, storage_path, alt_text, sort_order, is_cover, linked_social_post_id"
      )
      .eq("listing_id", id)
      .order("sort_order", { ascending: true }),

    supabase
      .from("social_posts")
      .select("id, title, cached_thumbnail_path, external_id")
      .order("created_at", { ascending: false }),

    supabase
      .from("listing_social_links")
      .select(
        `
        is_primary_tour,
        social_posts (
          id,
          platform,
          title,
          source_url,
          cached_thumbnail_path,
          external_id
        )
      `
      )
      .eq("listing_id", id),
  ]);

  if (!listingRes.data) {
    notFound();
  }

  const l = listingRes.data;

  const photos: AdminPhotoItem[] = (mediaRes.data ?? [])
    .map((m) => {
      const url = getPublicStorageUrl("listing-media", m.storage_path);
      if (!url) return null;
      return {
        id: m.id,
        url,
        altText: m.alt_text,
        sortOrder: m.sort_order,
        isCover: m.is_cover,
        linkedSocialPostId: m.linked_social_post_id,
      };
    })
    .filter((item): item is AdminPhotoItem => item !== null);

  const reels: VisualReelOption[] = (reelsRes.data ?? []).map((r) => ({
    id: r.id,
    title: r.title || "Property Walkthrough",
    posterUrl: getPublicStorageUrl("social-media", r.cached_thumbnail_path),
    externalId: r.external_id,
  }));

  const linkedReels: LinkedReelPreview[] = (linkedRes.data ?? [])
    .map((row) => {
      const post = Array.isArray(row.social_posts)
        ? row.social_posts[0]
        : row.social_posts;
      if (!post) return null;
      return {
        id: post.id,
        platform: post.platform,
        title: post.title || "Property Walkthrough",
        sourceUrl: post.source_url,
        posterUrl: getPublicStorageUrl("social-media", post.cached_thumbnail_path),
        externalId: post.external_id,
        isPrimaryTour: row.is_primary_tour,
      };
    })
    .filter((item): item is LinkedReelPreview => item !== null);

  return (
    <ListingMediaWorkspace
      listing={{
        id: l.id,
        slug: l.slug,
        title: l.title,
        headline: l.headline,
        category: l.category,
        propertyType: l.property_type,
        locationLabel: l.location_label,
        neighborhood: l.neighborhood,
        city: l.city,
        price: l.price,
        currency: l.currency,
        priceOnRequest: l.price_on_request,
        bedrooms: l.bedrooms,
        bathrooms: l.bathrooms,
        areaSqm: l.area_sqm,
        plotSizeLabel: l.plot_size_label,
        description: l.description,
        status: l.status,
        isFeatured: l.is_featured,
      }}
      photos={photos}
      reels={reels}
      linkedReels={linkedReels}
    />
  );
}