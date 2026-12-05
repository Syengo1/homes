// src/app/(marketing)/listings/page.tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublishedListings } from "@/features/listings/queries";
import { ListingsCatalog } from "@/features/listings/components/listings-catalog";

export const metadata: Metadata = {
  title: "Signature Residences",
  description:
    "Explore curated luxury homes, villas, and investment estates presented by Purity Homes.",
};

export const revalidate = 60;

export default async function PublicListingsPage() {
  const listings = await getPublishedListings();

  return (
    <Suspense
      fallback={
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-6 py-14 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full rounded-sm" />
          ))}
        </div>
      }
    >
      <ListingsCatalog listings={listings} />
    </Suspense>
  );
}