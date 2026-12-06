"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Film,
  MapPin,
  Maximize2,
  MessageCircle,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatListingPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ShowroomContactConfig, ShowroomReel } from "../types";

interface LinkedListingPanelProps {
  reel: ShowroomReel;
  contact: ShowroomContactConfig;
  activeListingIndex: number;
  onSelectListingIndex: (index: number) => void;
  /** Disables inner overflow wrapper when rendered inside the mobile bottom Sheet */
  inSheet?: boolean;
}

const PANEL_EASE = [0.22, 1, 0.36, 1] as const;

export function LinkedListingPanel({
  reel,
  contact,
  activeListingIndex,
  onSelectListingIndex,
  inSheet = false,
}: LinkedListingPanelProps) {
  const listings = reel.linkedListings;
  const activeListing = listings[activeListingIndex] ?? listings[0] ?? null;

  const hasAnySpecs =
    activeListing !== null &&
    (activeListing.bedrooms !== null ||
      activeListing.bathrooms !== null ||
      activeListing.areaSqm !== null);

  const visiblePhotos = activeListing ? activeListing.photos.slice(0, 4) : [];
  const extraPhotoCount = activeListing
    ? Math.max(0, activeListing.photos.length - visiblePhotos.length)
    : 0;

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = activeListing
      ? `${activeListing.title} — Purity Homes`
      : `${reel.title} — Purity Homes`;

    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Tour link copied to clipboard");
      }
    } catch {
      // User cancelled native share sheet
    }
  };

  const whatsappHref = (() => {
    if (!contact.whatsappNumber) return null;
    const digits = contact.whatsappNumber.replace(/[^\d]/g, "");
    if (!digits) return null;
    const message = activeListing
      ? `Hello Purity Homes, I just watched the video tour for "${activeListing.title}" (${activeListing.locationLabel}) and would like to schedule a private viewing.`
      : `Hello Purity Homes, I just watched your video tour "${reel.title}" and would like more details.`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  })();

  return (
    <div
      className={cn(
        "flex flex-col justify-between",
        !inSheet && "h-full min-h-0"
      )}
    >
      {/* Residence Dossier Body */}
      <div
        className={cn(
          !inSheet && "min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
        )}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${reel.id}-${activeListing?.id ?? "editorial"}`}
            initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
            transition={{ duration: 0.32, ease: PANEL_EASE }}
            className="space-y-5 pb-4"
          >
            {/* Multi-Listing Switcher (when one reel showcases multiple residences) */}
            {listings.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                {listings.map((item, idx) => {
                  const isSelected = idx === activeListingIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectListingIndex(idx)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-[11px] tracking-[0.14em] uppercase transition-colors",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                      )}
                    >
                      Residence 0{idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            {activeListing ? (
              <>
                {/* Category & Property Type */}
                <div className="flex items-center gap-3">
                  <Badge
                    variant="outline"
                    className="rounded-none border-foreground/30 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.2em] uppercase"
                  >
                    {activeListing.category === "invest"
                      ? "Investment"
                      : activeListing.category === "sold"
                        ? "Sold Archive"
                        : "For Sale"}
                  </Badge>
                  <span className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                    {activeListing.propertyType}
                  </span>
                </div>

                {/* Editorial Title & Price */}
                <div className="space-y-1.5">
                  <h2 className="font-display text-3xl leading-[1.12] font-medium text-foreground xl:text-4xl">
                    {activeListing.title}
                  </h2>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" strokeWidth={1.25} />
                    <span>{activeListing.locationLabel}</span>
                  </div>
                  <p className="pt-1.5 font-display text-2xl tracking-tight text-foreground">
                    {formatListingPrice(activeListing)}
                  </p>
                </div>

                {hasAnySpecs && (
                  <>
                    <Separator />
                    <div className="grid grid-cols-3 gap-4">
                      {activeListing.bedrooms !== null && (
                        <div className="space-y-1">
                          <span className="flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                            <BedDouble className="size-3.5" strokeWidth={1.25} />
                            Beds
                          </span>
                          <p className="text-base font-medium text-foreground">
                            {activeListing.bedrooms}
                          </p>
                        </div>
                      )}

                      {activeListing.bathrooms !== null && (
                        <div className="space-y-1">
                          <span className="flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                            <Bath className="size-3.5" strokeWidth={1.25} />
                            Baths
                          </span>
                          <p className="text-base font-medium text-foreground">
                            {activeListing.bathrooms}
                          </p>
                        </div>
                      )}

                      {activeListing.areaSqm !== null && (
                        <div className="space-y-1">
                          <span className="flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                            <Maximize2 className="size-3.5" strokeWidth={1.25} />
                            Area
                          </span>
                          <p className="text-base font-medium text-foreground">
                            {activeListing.areaSqm.toLocaleString()} m²
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Linked Photo Strip (capped at 4 balanced frames) */}
                {visiblePhotos.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="block text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                      Residence Gallery
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {visiblePhotos.map((photo, idx) => (
                        <Link
                          key={photo.id}
                          href={`/listings/${activeListing.slug}`}
                          data-cursor="View Residence"
                          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-border bg-muted"
                        >
                          <Image
                            src={photo.url}
                            alt={photo.altText}
                            fill
                            sizes="120px"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                          {idx === visiblePhotos.length - 1 &&
                          extraPhotoCount > 0 ? (
                            <span className="absolute inset-0 flex items-center justify-center bg-media-stage/60 text-[11px] font-medium tracking-[0.14em] text-media-foreground backdrop-blur-[1px]">
                              +{extraPhotoCount}
                            </span>
                          ) : (
                            photo.isLinkedToCurrentReel && (
                              <span
                                title="Featured in this reel"
                                className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-media-stage/80 text-media-foreground backdrop-blur-sm"
                              >
                                <Film className="size-2.5" strokeWidth={1.5} />
                              </span>
                            )
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reel Caption */}
                {reel.caption && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {reel.caption}
                  </p>
                )}
              </>
            ) : (
              /* Editorial Reel (Not yet tied to a specific listing) */
              <div className="space-y-4">
                <Badge
                  variant="outline"
                  className="rounded-none border-foreground/30 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.2em] uppercase"
                >
                  Creator Journal
                </Badge>
                <h2 className="font-display text-3xl leading-[1.15] text-foreground">
                  {reel.title}
                </h2>
                {reel.caption && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {reel.caption}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Pinned Conversion CTAs */}
      <div className="mt-4 shrink-0 space-y-3 border-t border-border pt-5">
        <div className="flex flex-wrap gap-2.5">
          {activeListing ? (
            <Link
              href={`/listings/${activeListing.slug}`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "min-w-[180px] flex-1 rounded-sm tracking-[0.14em] uppercase"
              )}
            >
              Explore Residence
              <ArrowRight className="ml-2 size-4" strokeWidth={1.25} />
            </Link>
          ) : (
            <Link
              href="/listings"
              className={cn(
                buttonVariants({ size: "lg" }),
                "flex-1 rounded-sm tracking-[0.14em] uppercase"
              )}
            >
              Browse All Listings
              <ArrowRight className="ml-2 size-4" strokeWidth={1.25} />
            </Link>
          )}

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "shrink-0 rounded-sm tracking-[0.14em] uppercase"
              )}
            >
              <MessageCircle className="mr-2 size-4" strokeWidth={1.25} />
              WhatsApp
            </a>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <a
            href={contact.tiktokProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Follow {contact.tiktokHandle}
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
          >
            <Share2 className="size-3.5" strokeWidth={1.25} />
            Share Tour
          </button>
        </div>
      </div>
    </div>
  );
}