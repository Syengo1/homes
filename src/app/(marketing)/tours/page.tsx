// src/app/(marketing)/tours/page.tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getShowroomData } from "@/features/media-player/queries";
import { ReelsShowroom } from "@/features/media-player/components/reels-showroom";

export const metadata: Metadata = {
  title: "Video Tours",
  description:
    "Watch curated luxury residence walkthroughs from Purity Homes and jump directly to each featured property listing.",
};

export const revalidate = 60;

function ShowroomSkeleton() {
  return (
    <div className="mx-auto grid h-[calc(100dvh-96px)] max-w-[1440px] grid-cols-1 gap-8 px-6 py-6 lg:grid-cols-[235px_420px_1fr]">
      <div className="hidden space-y-3 lg:block">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-sm" />
        ))}
      </div>
      <Skeleton className="mx-auto aspect-[9/16] h-full max-h-[76dvh] w-full max-w-[420px] rounded-lg" />
      <Skeleton className="hidden h-full w-full rounded-sm lg:block" />
    </div>
  );
}

export default async function ToursPage() {
  const { reels, contact } = await getShowroomData();

  return (
    <div className="bg-background">
      <Suspense fallback={<ShowroomSkeleton />}>
        <ReelsShowroom reels={reels} contact={contact} />
      </Suspense>
    </div>
  );
}