import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/security";
import { getPublicStorageUrl } from "@/lib/media/tiktok";
import {
  ListingsStudioClient,
  type AdminListingRow,
} from "@/features/media-upload/components/listings-studio-client";

export const metadata: Metadata = {
  title: "Listings & Media",
};

export const dynamic = "force-dynamic";

export default async function AdminListingsPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("listings")
    .select(
      `
      id,
      title,
      headline,
      location_label,
      neighborhood,
      city,
      category,
      property_type,
      price,
      currency,
      price_on_request,
      bedrooms,
      bathrooms,
      area_sqm,
      plot_size_label,
      description,
      status,
      is_featured,
      listing_media ( storage_path, is_cover, sort_order ),
      listing_social_links ( social_post_id )
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load admin residences: ${error.message}`);
  }

  const listings: AdminListingRow[] = (data ?? []).map((row) => {
    const media = Array.isArray(row.listing_media) ? row.listing_media : [];
    const cover =
      media.find((m) => m.is_cover) ??
      [...media].sort((a, b) => a.sort_order - b.sort_order)[0];

    return {
      id: row.id,
      title: row.title,
      headline: row.headline,
      locationLabel: row.location_label,
      neighborhood: row.neighborhood,
      city: row.city,
      category: row.category,
      propertyType: row.property_type,
      price: row.price,
      currency: row.currency,
      priceOnRequest: row.price_on_request,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      areaSqm: row.area_sqm,
      plotSizeLabel: row.plot_size_label,
      description: row.description,
      status: row.status,
      isFeatured: row.is_featured,
      coverUrl: getPublicStorageUrl("listing-media", cover?.storage_path),
      photoCount: media.length,
      reelCount: Array.isArray(row.listing_social_links)
        ? row.listing_social_links.length
        : 0,
    };
  });

  return <ListingsStudioClient listings={listings} />;
}