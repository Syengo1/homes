// src/app/page.tsx
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Film,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { HERO_MEDIA } from "@/lib/constants";
import { formatListingPrice } from "@/lib/format";
import { getPublishedListings } from "@/features/listings/queries";
import { getShowroomData } from "@/features/media-player/queries";
import { ReelSpotlightCard } from "@/features/media-player/components/reel-spotlight-card";
import { Navbar } from "@/components/navigation/Navbar";
import { ActionButton } from "@/components/navigation/ActionButton";
import { HeroSection } from "@/components/hero/HeroSection";
import { BrandLogo } from "@/components/navigation/BrandLogo";

export const revalidate = 60;

const ADVISORY_PILLARS = [
  {
    index: "01",
    title: "Acquisition & Buying",
    copy: "Discreet access to Nairobi's finest villas, penthouses, and off-market residences with full due diligence.",
    ctaLabel: "Browse For Sale",
    href: "/listings?category=buy",
  },
  {
    index: "02",
    title: "Creator-Led Selling",
    copy: "Editorial photography paired with high-reach vertical cinema walkthroughs on TikTok to command qualified buyer attention.",
    ctaLabel: "List a Property",
    href: "/#inquire",
  },
  {
    index: "03",
    title: "Real Estate Investing",
    copy: "Yield-driven residential and coastal estates structured for strong executive rental returns and long-term capital growth.",
    ctaLabel: "Explore Investments",
    href: "/listings?category=invest",
  },
] as const;

function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const supabase = await createClient();

  const [listings, showroom, settingsRes] = await Promise.all([
    getPublishedListings(),
    getShowroomData(),
    supabase
      .from("site_settings")
      .select(
        "brand_name, brand_tagline, contact_email, whatsapp_number, booking_url"
      )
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

  const bookingHref = sanitizeExternalUrl(settingsRes.data?.booking_url);
  const contactEmail = settingsRes.data?.contact_email?.trim() || null;

  const activePortfolioCount = listings.filter((l) => l.category !== "sold").length;
  const videoTourCount = showroom.reels.length;

  return (
    <div className="relative flex min-h-dvh w-full flex-col bg-background text-foreground">
      <Navbar
        tiktokUrl={showroom.contact.tiktokProfileUrl}
        tiktokHandle={showroom.contact.tiktokHandle}
      />

      <main
        id="main"
        data-ph-main=""
        className="relative flex w-full flex-1 flex-col"
      >
        <h1 className="sr-only">
          Purity Homes — Luxury Living, Signature Residences & Private Video Tours
        </h1>

        {/* 100dvh 3-Stage Editorial Hero Choreography */}
        <HeroSection posterUrl={heroPoster} />

        {/* Scroll trigger: reveals top-left Purity Homes lockup in Navbar */}
        <div
          id="logotrigger"
          className="h-px w-full bg-media-stage"
          aria-hidden="true"
        />

        {/* Editorial Obsidian Manifesto Band */}
        <section className="relative flex min-h-[78dvh] w-full flex-col justify-between bg-media-stage text-media-foreground">
          <div
            className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center"
            style={{
              padding:
                "clamp(96px, 12vw, 180px) max(20px, calc(var(--ph-page-w, 100vw) * 0.03)) clamp(72px, 8vw, 120px)",
            }}
          >
            <p className="mb-5 text-[11px] font-medium tracking-[0.28em] text-media-muted uppercase">
              Buy · Sell · Invest
            </p>
            <p
              className="max-w-[18ch] font-display font-normal text-media-foreground"
              style={{
                fontSize:
                  "clamp(34px, calc(var(--ph-page-w, 100vw) * 0.056), 92px)",
                lineHeight: 1.03,
                letterSpacing: "-0.02em",
              }}
            >
              Architecture curated with quiet restraint, brought to life through
              cinematic residence walkthroughs.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4 sm:mt-12">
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
          </div>

          {/* Grounded Live Portfolio Ledger Strip */}
          <div className="border-t border-media-foreground/12">
            <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-6 px-5 py-7 sm:grid-cols-3 sm:px-8 lg:px-12">
              <div>
                <p className="text-[10px] tracking-[0.24em] text-media-muted uppercase">
                  Active Portfolio
                </p>
                <p className="mt-1 font-display text-2xl text-media-foreground sm:text-3xl">
                  {String(activePortfolioCount).padStart(2, "0")} Residences
                </p>
              </div>
              <div>
                <p className="text-[10px] tracking-[0.24em] text-media-muted uppercase">
                  Cinema Walkthroughs
                </p>
                <p className="mt-1 font-display text-2xl text-media-foreground sm:text-3xl">
                  {String(videoTourCount).padStart(2, "0")} Video Tours
                </p>
              </div>
              <div className="col-span-2 border-t border-media-foreground/10 pt-4 sm:col-span-1 sm:border-t-0 sm:pt-0">
                <p className="text-[10px] tracking-[0.24em] text-media-muted uppercase">
                  Primary Markets
                </p>
                <p className="mt-1 font-display text-2xl text-media-foreground sm:text-3xl">
                  Nairobi &amp; Coast
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Scroll trigger: shifts Navbar ink from on-media obsidian to semantic page theme */}
        <div id="colortrigger" className="h-px w-full" aria-hidden="true" />

        {/* Signature Residences Showcase */}
        <section
          id="residences"
          className="mx-auto w-full max-w-[1440px] scroll-mt-24 px-5 py-20 sm:px-8 lg:px-12 lg:py-32"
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
            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:gap-x-10 lg:gap-y-16">
              {featuredListings.map((item, idx) => (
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
                      <div className="flex h-full flex-col items-center justify-center gap-2 bg-media-stage text-media-muted">
                        <Building2 className="size-8" strokeWidth={1} />
                        <span className="text-[10px] tracking-[0.24em] uppercase">
                          Photography Pending
                        </span>
                      </div>
                    )}

                    {/* Top-Left Category & Index Tag */}
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                      <span className="bg-media-stage/85 px-2.5 py-1 text-[10px] font-medium tracking-[0.18em] text-media-foreground uppercase backdrop-blur-sm">
                        {item.category === "invest"
                          ? "Investment"
                          : item.category === "sold"
                            ? "Sold Archive"
                            : "For Sale"}
                      </span>
                      <span className="bg-media-stage/60 px-2 py-1 text-[10px] tracking-[0.18em] text-media-foreground/85 tabular-nums backdrop-blur-sm">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {item.reelCount > 0 && (
                      <span className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full border border-media-foreground/25 bg-media-stage/80 px-3 py-1 text-[10px] tracking-[0.16em] text-media-foreground uppercase backdrop-blur-md">
                        <Film className="size-3" strokeWidth={1.5} />
                        Video Tour
                      </span>
                    )}
                  </Link>

                  <div className="mt-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <Link
                      href={`/listings/${item.slug}`}
                      className="font-display text-2xl leading-snug text-foreground transition-opacity hover:opacity-75 sm:text-3xl"
                    >
                      {item.title}
                    </Link>
                    <span className="shrink-0 font-display text-lg text-foreground sm:text-xl">
                      {formatListingPrice(item)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 shrink-0" strokeWidth={1.25} />
                      {item.locationLabel}
                    </span>

                    <div className="flex flex-wrap items-center gap-4">
                      {item.bedrooms !== null && (
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="size-3.5" strokeWidth={1.25} />
                          {item.bedrooms} Beds
                        </span>
                      )}
                      {item.bathrooms !== null && (
                        <span className="inline-flex items-center gap-1">
                          <Bath className="size-3.5" strokeWidth={1.25} />
                          {item.bathrooms} Baths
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

        {/* Creator Cinema Spotlight (@_purityhomes Walkthroughs) */}
        {featuredReels.length > 0 && (
          <section className="w-full border-y border-border bg-muted/35 py-20 lg:py-28">
            <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
                    Creator Showcase • {showroom.contact.tiktokHandle}
                  </p>
                  <h2 className="mt-2 font-display text-4xl font-normal text-foreground sm:text-5xl">
                    Inside the Residences
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                    Step directly into curated video tours paired with floor
                    specifications, galleries, and instant viewing requests.
                  </p>
                </div>

                <ActionButton
                  text="Open Showroom"
                  href="/tours"
                  variant="primary"
                />
              </div>

              {/* Snap-Scroll Rail on Phones -> 2-Col Tablet -> 4-Col Desktop */}
              <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
                {featuredReels.map((reel, idx) => (
                  <ReelSpotlightCard key={reel.id} reel={reel} index={idx} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Buy / Sell / Invest Advisory Band */}
        <section
          id="advisory"
          className="mx-auto w-full max-w-[1440px] scroll-mt-24 px-5 py-20 sm:px-8 lg:px-12 lg:py-32"
        >
          <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
            Private Client Advisory
          </p>
          <h2 className="mt-2 max-w-2xl font-display text-4xl font-normal text-foreground sm:text-5xl">
            Every transaction guided with discretion, clarity, and digital reach.
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-6 border-t border-border pt-10 md:grid-cols-3 lg:gap-8">
            {ADVISORY_PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="flex flex-col justify-between rounded-sm border border-border/75 bg-card p-6 transition-colors hover:border-foreground/30 sm:p-7"
              >
                <div className="space-y-3">
                  <span className="font-sans text-xs tracking-[0.22em] text-muted-foreground tabular-nums">
                    {pillar.index}
                  </span>
                  <h3 className="font-display text-2xl text-foreground sm:text-[26px]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pillar.copy}
                  </p>
                </div>

                <Link
                  href={pillar.href}
                  className="mt-8 inline-flex w-fit items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-foreground uppercase underline-offset-4 transition-opacity hover:underline"
                >
                  {pillar.ctaLabel}
                  <ArrowRight className="size-3.5" strokeWidth={1.25} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Direct Consultation CTA Band */}
        <section
          id="inquire"
          className="w-full scroll-mt-24 border-t border-border bg-media-stage py-20 text-media-foreground lg:py-28"
        >
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-10 px-5 sm:px-8 lg:flex-row lg:items-end lg:px-12">
            <div className="space-y-3">
              <p className="text-[10px] font-medium tracking-[0.28em] text-media-muted uppercase">
                Private Desk
              </p>
              <h2 className="max-w-xl font-display text-4xl leading-[1.08] font-normal sm:text-5xl lg:text-6xl">
                Arrange a Private Viewing or Portfolio Consultation.
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-media-muted">
                Confidential representation for buyers, diaspora investors, and
                luxury property owners across Kenya.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-media-foreground px-5 text-xs font-medium tracking-[0.16em] text-media-stage uppercase transition-opacity hover:opacity-90"
                >
                  <MessageCircle className="size-4" strokeWidth={1.25} />
                  WhatsApp Concierge
                </a>
              )}

              {bookingHref && (
                <a
                  href={bookingHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-media-foreground/30 px-5 text-xs font-medium tracking-[0.16em] text-media-foreground uppercase transition-colors hover:bg-media-foreground/10"
                >
                  <Calendar className="size-4" strokeWidth={1.25} />
                  Book Consultation
                </a>
              )}

              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-media-foreground/30 px-5 text-xs font-medium tracking-[0.16em] text-media-foreground uppercase transition-colors hover:bg-media-foreground/10"
                >
                  <Mail className="size-4" strokeWidth={1.25} />
                  Email Desk
                </a>
              )}

              <a
                href={showroom.contact.tiktokProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm border border-media-foreground/20 px-5 text-xs font-medium tracking-[0.16em] text-media-muted uppercase transition-colors hover:border-media-foreground/40 hover:text-media-foreground"
              >
                {showroom.contact.tiktokHandle}
                <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Footer (Landmark Sibling Outside <main>) */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-6 px-5 py-10 text-center sm:px-8 md:flex-row md:text-left lg:px-12">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <Link href="/" className="text-foreground no-underline">
              <BrandLogo surface="plain" />
            </Link>
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()}{" "}
              {settingsRes.data?.brand_name ?? "Purity Homes"}. Curated Luxury
              Real Estate.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs tracking-[0.16em] text-muted-foreground uppercase"
          >
            <Link href="/listings" className="transition-colors hover:text-foreground">
              Residences
            </Link>
            <Link href="/tours" className="transition-colors hover:text-foreground">
              Video Tours
            </Link>
            <Link href="/#advisory" className="transition-colors hover:text-foreground">
              Advisory
            </Link>
            {contactEmail && (
              <a
                href={`mailto:${contactEmail}`}
                className="transition-colors hover:text-foreground"
              >
                {contactEmail}
              </a>
            )}
          </nav>
        </div>
      </footer>
    </div>
  );
}