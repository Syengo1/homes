// src/app/(marketing)/listings/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedListingBySlug } from "@/features/listings/queries";
import { ListingDetailView } from "@/features/listings/components/listing-detail-view";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getPublishedListingBySlug(slug);
  if (!listing) return { title: "Residence Not Found" };

  return {
    title: listing.title,
    description:
      listing.headline ||
      listing.description.slice(0, 155) ||
      `${listing.propertyType} in ${listing.locationLabel} — Purity Homes.`,
    openGraph: {
      title: `${listing.title} | Purity Homes`,
      description: `${listing.propertyType} in ${listing.locationLabel}`,
      images: listing.coverUrl ? [{ url: listing.coverUrl }] : [],
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getPublishedListingBySlug(slug);
  if (!listing) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.title,
    description: listing.description,
    image: listing.photos.map((p) => p.url),
    offers:
      listing.price !== null && !listing.priceOnRequest
        ? {
            "@type": "Offer",
            price: listing.price,
            priceCurrency: listing.currency,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ListingDetailView listing={listing} />
    </>
  );
}