"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { getReelCoverCandidates, getReelCoverMeta } from "../cover";
import type { ShowroomReel } from "../types";

interface ReelSpotlightCardProps {
  reel: ShowroomReel;
  index: number;
}

const PLATFORM_LABELS: Record<ShowroomReel["platform"], string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
};

function StandaloneCrestCanvas() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-media-stage"
    >
      <div
        className="absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 34%, color-mix(in oklab, var(--media-foreground) 16%, transparent) 0%, transparent 64%), linear-gradient(180deg, color-mix(in oklab, var(--media-foreground) 6%, transparent) 0%, transparent 45%, color-mix(in oklab, var(--media-stage) 96%, black) 100%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--media-foreground) 1px, transparent 1px), linear-gradient(to bottom, var(--media-foreground) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div className="absolute inset-x-0 top-[22%] flex flex-col items-center text-media-foreground/20">
        <svg
          width="52"
          height="42"
          viewBox="0 0 36 30"
          fill="none"
          className="shrink-0"
        >
          <path
            d="M2 15.5L18 3L34 15.5"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
          <path
            d="M6.5 16L18 7L29.5 16"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeLinecap="square"
            opacity="0.7"
          />
          <rect x="14.5" y="13.5" width="2.6" height="2.6" fill="currentColor" />
          <rect x="18.9" y="13.5" width="2.6" height="2.6" fill="currentColor" />
          <rect x="14.5" y="17.9" width="2.6" height="2.6" fill="currentColor" />
          <rect x="18.9" y="17.9" width="2.6" height="2.6" fill="currentColor" />
          <path
            d="M6 25.5H30"
            stroke="currentColor"
            strokeWidth="0.9"
            opacity="0.6"
          />
        </svg>
        <span className="mt-2 font-display text-[9px] tracking-[0.36em] uppercase">
          Purity Homes
        </span>
      </div>
    </div>
  );
}

export function ReelSpotlightCard({ reel, index }: ReelSpotlightCardProps) {
  const candidates = useMemo(() => getReelCoverCandidates(reel), [reel]);
  const meta = useMemo(() => getReelCoverMeta(reel), [reel]);
  const [coverIndex, setCoverIndex] = useState(0);

  const activeCoverUrl = candidates[coverIndex] ?? null;
  const platformLabel = PLATFORM_LABELS[reel.platform] ?? "Tour";

  return (
    <Link
      href={`/tours?tour=${reel.id}`}
      data-cursor="Watch Tour"
      className="group relative flex aspect-[9/15] w-[76vw] max-w-[300px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-sm border border-border bg-media-stage sm:w-auto sm:max-w-none"
    >
      {/* Resolved Thumbnail or Bespoke Architectural Crest Canvas */}
      {activeCoverUrl ? (
        <Image
          src={activeCoverUrl}
          alt={meta.headline}
          fill
          onError={() => setCoverIndex((prev) => prev + 1)}
          sizes="(max-width: 640px) 76vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <StandaloneCrestCanvas />
      )}

      {/* Editorial Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-media-stage/95 via-media-stage/25 to-media-stage/55 transition-opacity duration-500 group-hover:via-media-stage/15"
      />

      {/* Architectural Hairline Inset Frame */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[2px] border border-media-foreground/15 transition-colors duration-500 group-hover:border-media-foreground/35"
      />

      {/* Top Metadata Strip */}
      <div className="relative z-10 flex items-center justify-between gap-2 p-4">
        <span className="font-sans text-[10px] tracking-[0.22em] text-media-foreground/75 tabular-nums">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="rounded-full border border-media-foreground/20 bg-media-stage/60 px-2.5 py-0.5 text-[9px] font-medium tracking-[0.2em] text-media-foreground uppercase backdrop-blur-md">
          {platformLabel}
        </span>
      </div>

      {/* Centered Frosted Play Medallion */}
      <div className="pointer-events-none relative z-10 flex items-center justify-center">
        <span className="flex size-12 items-center justify-center rounded-full border border-media-foreground/35 bg-media-stage/55 text-media-foreground backdrop-blur-md transition-all duration-500 ease-out group-hover:scale-110 group-hover:border-media-foreground/70 group-hover:bg-media-stage/80">
          <Play className="ml-0.5 size-4" strokeWidth={1.35} />
        </span>
      </div>

      {/* Bottom Framed Dossier Caption */}
      <div className="relative z-10 space-y-1 p-4 text-media-foreground sm:p-5">
        <p className="truncate text-[10px] tracking-[0.2em] text-media-muted uppercase">
          {meta.eyebrow}
        </p>
        <p className="line-clamp-2 font-display text-xl leading-snug">
          {meta.headline}
        </p>
        {meta.priceLabel && (
          <p className="pt-0.5 font-sans text-[11px] tracking-[0.1em] text-media-foreground/80">
            {meta.priceLabel}
          </p>
        )}
      </div>
    </Link>
  );
}