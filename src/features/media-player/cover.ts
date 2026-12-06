// src/features/media-player/cover.ts
import { formatListingPrice } from "@/lib/format";
import type { ShowroomReel } from "./types";

/**
 * Returns prioritized cover image candidates for a reel:
 * 1. Cached social poster thumbnail (social_posts.cached_thumbnail_path)
 * 2. Residence photo explicitly tagged to this reel
 * 3. Primary cover / gallery photos of linked residences
 */
export function getReelCoverCandidates(reel: ShowroomReel): string[] {
  const candidates: string[] = [];

  const pushUnique = (url: string | null | undefined) => {
    if (url && !candidates.includes(url)) {
      candidates.push(url);
    }
  };

  pushUnique(reel.posterUrl);

  for (const listing of reel.linkedListings) {
    for (const photo of listing.photos) {
      if (photo.isLinkedToCurrentReel) {
        pushUnique(photo.url);
      }
    }
  }

  for (const listing of reel.linkedListings) {
    for (const photo of listing.photos) {
      pushUnique(photo.url);
    }
  }

  return candidates;
}

export interface ReelCoverMeta {
  headline: string;
  eyebrow: string;
  badge: string;
  priceLabel: string | null;
}

export function getReelCoverMeta(reel: ShowroomReel): ReelCoverMeta {
  const primary = reel.linkedListings[0] ?? null;
  const trimmedTitle = reel.title.trim();
  const isGenericTitle =
    !trimmedTitle ||
    trimmedTitle.toLowerCase() === "luxury residence walkthrough" ||
    trimmedTitle.toLowerCase() === "property walkthrough";

  const headline =
    primary && isGenericTitle
      ? primary.title
      : trimmedTitle || primary?.title || "Residence Walkthrough";

  const eyebrow = primary ? primary.locationLabel : "Purity Homes Cinema";

  const badge = primary
    ? primary.category === "invest"
      ? "Investment"
      : primary.category === "sold"
        ? "Sold Archive"
        : "For Sale"
    : "Creator Tour";

  const priceLabel = primary ? formatListingPrice(primary) : null;

  return { headline, eyebrow, badge, priceLabel };
}