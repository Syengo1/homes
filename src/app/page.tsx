// src/app/page.tsx
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Bath,
  BedDouble,
  Building2,
  Film,
  MapPin,
  Maximize2,
  MessageCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { HERO_MEDIA } from "@/lib/constants";
import { getPublishedListings } from "@/features/listings/queries";
import { getShowroomData } from "@/features/media-player/queries";
import { Navbar } from "@/components/navigation/Navbar";
import { ActionButton } from "@/components/navigation/ActionButton";
import { HeroSection } from "@/components/hero/HeroSection";
import { BrandLogo } from "@/components/navigation/BrandLogo";
import type { PublicListingCardItem } from "@/features/listings/types";

export const revalidate = 60;

function formatPrice(item: PublicListingCardItem): string {
  if (item.priceOnRequest || item.price === null) return "Price Upon Request";
  try {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: item.currency || "KES",
      maximumFractionDigits: 0,
    }).format(item.price);
  } catch {
    return `${item.currency} ${item.price.toLocaleString()}`;
  }
}

const ADVISORY_PILLARS = [
  {
    index: "01",
    title: "Acquisition & Buying",
    copy: "Discreet access to Nairobi's finest villas, penthouses, and off-market residences with full due diligence.",
  },
  {
    index: "02",
    title: "Creator-Led Selling",
    copy: "Editorial photography paired with high-reach vertical cinema walkthroughs on TikTok to command qualified buyer attention.",
  },
  {
    index: "03",
    title: "Real Estate Investing",
    copy: "Yield-driven residential and coastal estates structured for strong executive rental returns and long-term capital growth.",
  },
] as const;

export default async function HomePage() {
  const supabase = await createClient();

  const [listings, showroom, settingsRes] = await Promise.all([
    getPublishedListings(),
    getShowroomData(),
    supabase
      .from("site_settings")
      .select("brand_name, brand_tagline, contact_email, whatsapp_number")
      .maybeSingle(),
  ]);

  const featuredListings = listings.slice(0, 4);
  const featuredReels = showroom.reels.slice(0, 4);
  const heroPoster =
    featuredListings.find((l) => l.coverUrl)?.coverUrl ??
    HERO_MEDIA.fallbackPosterUrl;

  const whatsappDigits = settingsRes.data?.whatsapp_number?.replace(/[^\d]/g, "");
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        "Hello Purity Homes, I would like to arrange a private real estate consultation."
      )}`
    : null;

  return (
    <div className="relative min-h-dvh w-full bg-background text-foreground">
      <Navbar
        tiktokUrl={showroom.contact.tiktokProfileUrl}
        tiktokHandle={showroom.contact.tiktokHandle}
      />

      <main id="main" data-ph-main="" className="relative flex w-full flex-col">
        <h1 className="sr-only">
          Purity Homes — Luxury Living, Signature Residences & Private Video Tours
        </h1>

        {/* 100dvh 3-Stage Editorial Hero Choreography */}
        <HeroSection posterUrl={heroPoster} />

        {/* Scroll trigger: reveals top-left Purity Homes lockup in Navbar */}
        <div id="logotrigger" className="h-px w-full bg-media-stage" aria-hidden="true" />

        {/* Editorial Obsidian Manifesto Band */}
        <section
          className="flex min-h-[82dvh] w-full flex-col justify-center bg-media-stage text-media-foreground"
          style={{
            padding:
              "clamp(112px, 14vw, 210px) max(20px, calc(var(--ph-page-w, 100vw) * 0.03)) clamp(96px, 10vw, 150px)",
          }}
        >
          <p className="mb-6 text-[11px] font-medium tracking-[0.28em] text-media-muted uppercase">
            Buy · Sell · Invest
          </p>
          <p
            className="max-w-[18ch] font-display font-normal text-media-foreground"
            style={{
              fontSize: "clamp(38px, calc(var(--ph-page-w, 100vw) * 0.058), 96px)",
              lineHeight: 1.02,
              letterSpacing: "-0.02em",
            }}
          >
            Architecture curated with quiet restraint, brought to life through
            cinematic residence walkthroughs.
          </p>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <ActionButton
              text="Browse Portfolio"
              href="/listings"
              variant="on-media"
            />
            <Link
              href="/tours"
              data-cursor="Open Cinema"
              className="inline-flex items-center gap-2 border-b border-media-foreground/40 pb-1 text-xs font-medium tracking-[0.18em] text-media-foreground uppercase transition-opacity hover:opacity-75"
            >
              <Film className="size-3.5" strokeWidth={1.25} />
              Enter Reels Showroom
            </Link>
          </div>
        </section>

        {/* Scroll trigger: shifts Navbar ink from on-media obsidian to semantic page theme */}
        <div id="colortrigger" className="h-px w-full" aria-hidden="true" />

        {/* Signature Residences Showcase */}
        <section
          id="residences"
          className="mx-auto w-full max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
                Curated Collection
              </p>
              <h2 className="mt-2 font-display text-4xl font-normal text-foreground sm:text-5xl">
                Signature Residences
              </h2>
            </div>

            <ActionButton
              text="All Residences"
              href="/listings"
              variant="primary"
            />
          </div>

          {featuredListings.length === 0 ? (
            <div className="mt-12 rounded-sm border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
              New luxury residences are being prepared for release.
            </div>
          ) : (
            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
              {featuredListings.map((item) => (
                <article key={item.id} className="group flex flex-col">
                  <Link
                    href={`/listings/${item.slug}`}
                    data-cursor="View Residence"
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-border bg-muted"
                  >
                    {item.coverUrl ? (
                      <Image
                        src={item.coverUrl}
                        alt={item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <Building2 className="size-8" strokeWidth={1} />
                      </div>
                    )}

                    {item.reelCount > 0 && (
                      <span className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full border border-media-foreground/25 bg-media-stage/80 px-3 py-1 text-[10px] tracking-[0.16em] text-media-foreground uppercase backdrop-blur-md">
                        <Film className="size-3" strokeWidth={1.5} />
                        Video Tour
                      </span>
                    )}
                  </Link>

                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <Link
                      href={`/listings/${item.slug}`}
                      className="font-display text-2xl text-foreground transition-opacity hover:opacity-75 sm:text-3xl"
                    >
                      {item.title}
                    </Link>
                    <span className="shrink-0 font-display text-lg text-foreground sm:text-xl">
                      {formatPrice(item)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5" strokeWidth={1.25} />
                      {item.locationLabel}
                    </span>

                    <div className="flex items-center gap-4">
                      {item.bedrooms !== null && (
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="size-3.5" strokeWidth={1.25} />
                          {item.bedrooms}
                        </span>
                      )}
                      {item.bathrooms !== null && (
                        <span className="inline-flex items-center gap-1">
                          <Bath className="size-3.5" strokeWidth={1.25} />
                          {item.bathrooms}
                        </span>
                      )}
                      {item.areaSqm !== null && (
                        <span className="inline-flex items-center gap-1">
                          <Maximize2 className="size-3.5" strokeWidth={1.25} />
                          {item.areaSqm.toLocaleString()} m²
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Creator Cinema Spotlight (@_purityhomes TikTok Walkthroughs) */}
        {featuredReels.length > 0 && (
          <section className="w-full border-y border-border bg-muted/40 py-24 lg:py-28">
            <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
                    Creator Showcase • {showroom.contact.tiktokHandle}
                  </p>
                  <h2 className="mt-2 font-display text-4xl font-normal text-foreground sm:text-5xl">
                    Inside the Residences
                  </h2>
                </div>

                <ActionButton
                  text="Open Showroom"
                  href="/tours"
                  variant="primary"
                />
              </div>

              <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {featuredReels.map((reel) => {
                  const linked = reel.linkedListings[0];
                  return (
                    <Link
                      key={reel.id}
                      href={`/tours?tour=${reel.id}`}
                      data-cursor="Watch Tour"
                      className="group relative aspect-[9/15] overflow-hidden rounded-sm border border-border bg-media-stage"
                    >
                      {reel.posterUrl && (
                        <Image
                          src={reel.posterUrl}
                          alt={reel.title}
                          fill
                          sizes="(max-width: 1024px) 50vw, 25vw"
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-media-stage/90 via-media-stage/20 to-transparent" />

                      <div className="absolute inset-x-0 bottom-0 p-4 text-media-foreground sm:p-5">
                        <p className="text-[10px] tracking-[0.2em] text-media-muted uppercase">
                          {linked ? linked.locationLabel : "Creator Journal"}
                        </p>
                        <p className="mt-1 line-clamp-2 font-display text-lg leading-snug sm:text-xl">
                          {linked ? linked.title : reel.title}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Buy / Sell / Invest Advisory Band */}
        <section
          id="advisory"
          className="mx-auto w-full max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32"
        >
          <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
            Private Client Advisory
          </p>
          <h2 className="mt-2 max-w-2xl font-display text-4xl font-normal text-foreground sm:text-5xl">
            Every transaction guided with discretion, clarity, and digital reach.
          </h2>

          <div className="mt-14 grid grid-cols-1 gap-8 border-t border-border pt-10 md:grid-cols-3">
            {ADVISORY_PILLARS.map((pillar) => (
              <div key={pillar.index} className="space-y-3">
                <span className="font-sans text-xs tracking-[0.2em] text-muted-foreground">
                  {pillar.index}
                </span>
                <h3 className="font-display text-2xl text-foreground">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {pillar.copy}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Direct Consultation CTA Band */}
        <section
          id="inquire"
          className="w-full border-t border-border bg-media-stage py-24 text-media-foreground"
        >
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-10 px-5 sm:px-8 lg:flex-row lg:items-end lg:px-12">
            <div>
              <p className="text-[10px] font-medium tracking-[0.28em] text-media-muted uppercase">
                Private Desk
              </p>
              <h2 className="mt-2 max-w-xl font-display text-4xl font-normal sm:text-6xl">
                Arrange a Private Viewing or Portfolio Consultation.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-sm bg-media-foreground px-5 py-3 text-xs font-medium tracking-[0.16em] text-media-stage uppercase transition-opacity hover:opacity-90"
                >
                  <MessageCircle className="size-4" strokeWidth={1.25} />
                  WhatsApp Concierge
                </a>
              )}

              <a
                href={showroom.contact.tiktokProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-media-foreground/30 px-5 py-3 text-xs font-medium tracking-[0.16em] text-media-foreground uppercase transition-colors hover:bg-media-foreground/10"
              >
                {showroom.contact.tiktokHandle}
                <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
              </a>
            </div>
          </div>
        </section>

        {/* Editorial Footer */}
        <footer className="border-t border-border bg-card">
          <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-6 px-5 py-10 text-center sm:flex-row sm:px-8 sm:text-left lg:px-12">
            <Link href="/" className="text-foreground no-underline">
              <BrandLogo />
            </Link>
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs tracking-[0.16em] text-muted-foreground uppercase">
              <Link href="/listings" className="hover:text-foreground">
                Residences
              </Link>
              <Link href="/tours" className="hover:text-foreground">
                Video Tours
              </Link>
              {settingsRes.data?.contact_email && (
                <a
                  href={`mailto:${settingsRes.data.contact_email}`}
                  className="hover:text-foreground"
                >
                  {settingsRes.data.contact_email}
                </a>
              )}
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}