// src/features/media-player/types.ts
export interface ReelPhotoPreview {
  id: string;
  url: string;
  altText: string;
  isCover: boolean;
  isLinkedToCurrentReel: boolean;
}

export interface LinkedListingSummary {
  id: string;
  slug: string;
  title: string;
  headline: string | null;
  category: "buy" | "invest" | "sold";
  propertyType: string;
  price: number | null;
  currency: string;
  priceOnRequest: boolean;
  locationLabel: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqm: number | null;
  isPrimaryTour: boolean;
  photos: ReelPhotoPreview[];
}

export interface ShowroomReel {
  id: string;
  platform: "tiktok" | "instagram" | "youtube";
  externalId: string;
  sourceUrl: string;
  title: string;
  caption: string;
  posterUrl: string | null;
  fallbackVideoUrl: string | null;
  isFeatured: boolean;
  linkedListings: LinkedListingSummary[];
}

export interface ShowroomContactConfig {
  whatsappNumber: string | null;
  tiktokProfileUrl: string;
  tiktokHandle: string;
}