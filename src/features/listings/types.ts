export interface PublicListingPhoto {
  id: string;
  url: string;
  altText: string;
  caption: string | null;
  isCover: boolean;
  linkedSocialPostId: string | null;
}

export interface PublicListingReel {
  id: string;
  platform: "tiktok" | "instagram" | "youtube";
  externalId: string;
  sourceUrl: string;
  title: string;
  posterUrl: string | null;
  isPrimaryTour: boolean;
}

export interface PublicListingCardItem {
  id: string;
  slug: string;
  title: string;
  category: "buy" | "invest" | "sold";
  propertyType: string;
  price: number | null;
  currency: string;
  priceOnRequest: boolean;
  locationLabel: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqm: number | null;
  isFeatured: boolean;
  coverUrl: string | null;
  photoCount: number;
  primaryReelId: string | null;
  reelCount: number;
}

export interface PublicListingDetail extends PublicListingCardItem {
  headline: string | null;
  neighborhood: string | null;
  city: string;
  description: string;
  plotSizeLabel: string | null;
  highlights: string[];
  specs: Array<{ label: string; value: string }>;
  photos: PublicListingPhoto[];
  reels: PublicListingReel[];
  whatsappNumber: string | null;
}