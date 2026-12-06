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
    <div className="mx-auto flex h-[calc(100dvh-68px)] max-w-[1440px] flex-col gap-3 px-3 py-3 sm:px-6 min-[810px]:h-[calc(100dvh-96px)] lg:grid lg:grid-cols-[235px_420px_1fr] lg:gap-8 lg:px-10 lg:py-5">
      <div className="hidden space-y-3 lg:block">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-sm" />
        ))}
      </div>
      <Skeleton className="mx-auto aspect-[9/16] min-h-0 w-full max-w-[420px] flex-1 rounded-lg lg:max-h-[76dvh]" />
      <Skeleton className="mx-auto h-14 w-full max-w-[420px] shrink-0 rounded-sm lg:hidden" />
      <Skeleton className="hidden h-full w-full rounded-sm lg:block" />
    </div>
  );
}

export default async function ToursPage() {
  const { reels, contact } = await getShowroomData();

  return (
    <div className="overscroll-none bg-background">
      <Suspense fallback={<ShowroomSkeleton />}>
        <ReelsShowroom reels={reels} contact={contact} />
      </Suspense>
    </div>
  );
}