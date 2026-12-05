"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Bath,
  BedDouble,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  LandPlot,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ActionButton } from "@/components/navigation/ActionButton";
import { formatListingPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { submitInquiryAction } from "@/features/inquiries/actions";
import type { PublicListingDetail } from "../types";

export function ListingDetailView({
  listing,
}: {
  listing: PublicListingDetail;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [message, setMessage] = useState("");

  const activeLightboxPhoto =
    lightboxIndex !== null ? (listing.photos[lightboxIndex] ?? null) : null;

  // Keyboard navigation while lightbox is open
  useEffect(() => {
    if (lightboxIndex === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev !== null && prev < listing.photos.length - 1 ? prev + 1 : prev
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, listing.photos.length]);

  const whatsappHref = (() => {
    if (!listing.whatsappNumber) return null;
    const digits = listing.whatsappNumber.replace(/[^\d]/g, "");
    if (!digits) return null;
    const text = `Hello Purity Homes, I am interested in "${listing.title}" (${listing.locationLabel}) and would like to arrange a private viewing.`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  })();

  const handleInquirySubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const res = await submitInquiryAction({
        listingId: listing.id,
        fullName,
        email,
        phone,
        preferredDate,
        intent: "viewing",
        message,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setSubmitted(true);
      toast.success("Private viewing inquiry received.");
    });
  };

  return (
    <article className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Top Breadcrumb & Header */}
      <Link
        href="/listings"
        className="inline-flex items-center gap-1.5 text-xs tracking-[0.16em] text-muted-foreground uppercase transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" strokeWidth={1.25} />
        All Residences
      </Link>

      <header className="mt-5 flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              variant="outline"
              className="rounded-none border-foreground/30 text-[10px] tracking-[0.2em] uppercase"
            >
              {listing.category === "invest"
                ? "Investment"
                : listing.category === "sold"
                  ? "Sold Archive"
                  : "For Sale"}
            </Badge>
            <span className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
              {listing.propertyType}
            </span>
          </div>

          <h1 className="font-display text-4xl leading-[1.1] font-medium text-foreground sm:text-5xl">
            {listing.title}
          </h1>

          {listing.headline && (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {listing.headline}
            </p>
          )}

          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0" strokeWidth={1.25} />
            {listing.locationLabel}
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 lg:items-end">
          <p className="font-display text-3xl text-foreground sm:text-4xl">
            {formatListingPrice(listing)}
          </p>

          {listing.primaryReelId && (
            <ActionButton
              text="Watch Video Tour"
              href={`/tours?tour=${listing.primaryReelId}`}
              variant="primary"
            />
          )}
        </div>
      </header>

      {/* Architectural Photo Gallery */}
      {listing.photos.length > 0 && (
        <section aria-label="Residence photographs" className="mt-8">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Hero Cover Photo */}
            <button
              type="button"
              data-cursor="Expand Photo"
              onClick={() => setLightboxIndex(0)}
              className={cn(
                "group relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-border bg-muted md:aspect-[16/11]",
                listing.photos.length > 1 ? "md:col-span-8" : "md:col-span-12"
              )}
            >
              <Image
                src={listing.photos[0].url}
                alt={listing.photos[0].altText}
                fill
                loading="eager"
                sizes={
                  listing.photos.length > 1
                    ? "(max-width: 768px) 100vw, 66vw"
                    : "100vw"
                }
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              {listing.photos[0].linkedSocialPostId && (
                <span className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-media-stage/80 px-3 py-1 text-[10px] tracking-[0.16em] text-media-foreground uppercase backdrop-blur-md">
                  <Film className="size-3" strokeWidth={1.5} />
                  Featured in Reel
                </span>
              )}
            </button>

            {/* Secondary Stacked Thumbnails */}
            {listing.photos.length > 1 && (
              <div className="grid grid-cols-2 gap-3 md:col-span-4 md:grid-cols-1">
                {listing.photos.slice(1, 3).map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    data-cursor={
                      idx === 1 && listing.photos.length > 3
                        ? "View Gallery"
                        : "Expand Photo"
                    }
                    onClick={() => setLightboxIndex(idx + 1)}
                    className="group relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-border bg-muted md:aspect-auto md:h-full"
                  >
                    <Image
                      src={photo.url}
                      alt={photo.altText}
                      fill
                      sizes="(max-width: 768px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    {idx === 1 && listing.photos.length > 3 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-media-stage/55 text-xs font-medium tracking-[0.18em] text-media-foreground uppercase backdrop-blur-[1px]">
                        +{listing.photos.length - 3} More Photos
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Main Content + Sticky Private Viewing Form */}
      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7 xl:col-span-8">
          {/* Specs Strip */}
          <div className="grid grid-cols-2 gap-6 border-y border-border py-6 sm:grid-cols-4">
            {listing.bedrooms !== null && (
              <div>
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  <BedDouble className="size-3.5" strokeWidth={1.25} />
                  Bedrooms
                </span>
                <p className="mt-1 font-display text-2xl text-foreground">
                  {listing.bedrooms}
                </p>
              </div>
            )}
            {listing.bathrooms !== null && (
              <div>
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  <Bath className="size-3.5" strokeWidth={1.25} />
                  Bathrooms
                </span>
                <p className="mt-1 font-display text-2xl text-foreground">
                  {listing.bathrooms}
                </p>
              </div>
            )}
            {listing.areaSqm !== null && (
              <div>
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  <Maximize2 className="size-3.5" strokeWidth={1.25} />
                  Living Area
                </span>
                <p className="mt-1 font-display text-2xl text-foreground">
                  {listing.areaSqm.toLocaleString()} m²
                </p>
              </div>
            )}
            {listing.plotSizeLabel ? (
              <div>
                <span className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  <LandPlot className="size-3.5" strokeWidth={1.25} />
                  Plot Size
                </span>
                <p className="mt-1 font-display text-2xl text-foreground">
                  {listing.plotSizeLabel}
                </p>
              </div>
            ) : (
              <div>
                <span className="block text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  Residence Type
                </span>
                <p className="mt-1 font-display text-2xl text-foreground">
                  {listing.propertyType}
                </p>
              </div>
            )}
          </div>

          {/* Editorial Narrative */}
          {listing.description && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl text-foreground">
                Architectural Overview
              </h2>
              <p className="whitespace-pre-line text-sm leading-8 text-muted-foreground">
                {listing.description}
              </p>
            </section>
          )}

          {/* Residence Highlights */}
          {listing.highlights.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl text-foreground">
                Signature Highlights
              </h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {listing.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-sm border border-border bg-card px-4 py-3 text-xs leading-relaxed text-foreground"
                  >
                    <Check
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                      strokeWidth={1.5}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Detailed Specifications Ledger */}
          {listing.specs.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl text-foreground">
                Property Specifications
              </h2>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-border pt-4 sm:grid-cols-2">
                {listing.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-baseline justify-between gap-4 border-b border-border/60 pb-2.5 text-xs"
                  >
                    <dt className="tracking-[0.14em] text-muted-foreground uppercase">
                      {spec.label}
                    </dt>
                    <dd className="text-right font-medium text-foreground">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Linked Social Walkthrough Cards */}
          {listing.reels.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-foreground">
                  Video Walkthroughs
                </h2>
                <Link
                  href="/tours"
                  className="text-xs tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
                >
                  Open Showroom
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {listing.reels.map((reel) => (
                  <Link
                    key={reel.id}
                    href={`/tours?tour=${reel.id}`}
                    data-cursor="Watch Tour"
                    className="group flex items-center gap-4 rounded-sm border border-border bg-card p-3 transition-colors hover:border-foreground/40"
                  >
                    <div className="relative aspect-[9/14] w-16 shrink-0 overflow-hidden rounded-[2px] bg-media-stage">
                      {reel.posterUrl ? (
                        <Image
                          src={reel.posterUrl}
                          alt={reel.title}
                          fill
                          sizes="64px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-media-muted">
                          <Film className="size-4" strokeWidth={1.25} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                        {reel.platform} Tour
                      </p>
                      <p className="mt-1 line-clamp-2 font-display text-lg leading-snug text-foreground">
                        {reel.title}
                      </p>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] tracking-[0.14em] text-foreground uppercase">
                        Play in Cinema
                        <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Private Viewing Card */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-28 rounded-sm border border-border bg-card p-7">
            <p className="text-[10px] tracking-[0.24em] text-muted-foreground uppercase">
              Private Consultation
            </p>
            <h2 className="mt-1 font-display text-2xl text-foreground">
              Arrange a Viewing
            </h2>

            {submitted ? (
              <div className="mt-6 space-y-3 rounded-sm border border-border bg-muted/40 p-5">
                <CheckCircle2
                  className="size-6 text-foreground"
                  strokeWidth={1.25}
                />
                <p className="font-display text-xl text-foreground">
                  Inquiry Confirmed
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Purity Homes has received your private viewing request for{" "}
                  {listing.title} and will reach out shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="inq-name" className="text-[11px] uppercase">
                    Full Name *
                  </Label>
                  <Input
                    id="inq-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="h-10 rounded-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inq-email" className="text-[11px] uppercase">
                    Email *
                  </Label>
                  <Input
                    id="inq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 rounded-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="inq-phone" className="text-[11px] uppercase">
                      Phone / WhatsApp
                    </Label>
                    <Input
                      id="inq-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+254..."
                      className="h-10 rounded-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="inq-date" className="text-[11px] uppercase">
                      Preferred Date
                    </Label>
                    <Input
                      id="inq-date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="h-10 rounded-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inq-msg" className="text-[11px] uppercase">
                    Message
                  </Label>
                  <Textarea
                    id="inq-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share preferred timing or investment questions..."
                    className="rounded-sm"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-11 w-full rounded-sm text-xs tracking-[0.16em] uppercase"
                >
                  {isPending ? (
                    <>
                      <Loader2
                        className="mr-2 size-4 animate-spin"
                        strokeWidth={1.5}
                      />
                      Sending Request
                    </>
                  ) : (
                    "Request Private Viewing"
                  )}
                </Button>
              </form>
            )}

            {whatsappHref && (
              <>
                <Separator className="my-5" />
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-10 w-full rounded-sm text-xs tracking-[0.14em] uppercase"
                  )}
                >
                  <MessageCircle className="mr-2 size-4" strokeWidth={1.25} />
                  Inquire via WhatsApp
                </a>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Fullscreen Lightbox Dialog */}
      <Dialog
        open={lightboxIndex !== null}
        onOpenChange={(open) => !open && setLightboxIndex(null)}
      >
        <DialogContent
          data-lenis-prevent=""
          className="max-w-5xl rounded-sm border-border bg-media-stage p-3 text-media-foreground sm:p-5"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{listing.title} Photograph</DialogTitle>
          </DialogHeader>

          {activeLightboxPhoto && lightboxIndex !== null && (
            <div className="space-y-3">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-media-stage">
                <Image
                  src={activeLightboxPhoto.url}
                  alt={activeLightboxPhoto.altText}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <p className="text-xs text-media-muted">
                  {lightboxIndex + 1} / {listing.photos.length} —{" "}
                  {activeLightboxPhoto.caption || activeLightboxPhoto.altText}
                </p>

                <div className="flex items-center gap-2">
                  {activeLightboxPhoto.linkedSocialPostId && (
                    <Link
                      href={`/tours?tour=${activeLightboxPhoto.linkedSocialPostId}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-media-foreground/30 px-3 py-1 text-[10px] tracking-[0.16em] text-media-foreground uppercase transition-colors hover:bg-media-foreground hover:text-media-stage"
                    >
                      <Film className="size-3" strokeWidth={1.5} />
                      Watch Tagged Reel
                    </Link>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={lightboxIndex === 0}
                    onClick={() => setLightboxIndex((i) => (i ? i - 1 : 0))}
                    aria-label="Previous photo"
                    className="size-8 rounded-full border-media-foreground/25 bg-transparent text-media-foreground"
                  >
                    <ChevronLeft className="size-4" strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={lightboxIndex >= listing.photos.length - 1}
                    onClick={() =>
                      setLightboxIndex((i) =>
                        i !== null && i < listing.photos.length - 1 ? i + 1 : i
                      )
                    }
                    aria-label="Next photo"
                    className="size-8 rounded-full border-media-foreground/25 bg-transparent text-media-foreground"
                  >
                    <ChevronRight className="size-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </article>
  );
}