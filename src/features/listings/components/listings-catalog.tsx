"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useQueryState } from "nuqs";
import {
  Bath,
  BedDouble,
  Building2,
  Film,
  MapPin,
  Maximize2,
  RotateCcw,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionButton } from "@/components/navigation/ActionButton";
import { formatListingPrice } from "@/lib/format";
import { EASINGS } from "@/lib/motion";
import type { PublicListingCardItem } from "../types";

const CATEGORIES = [
  { value: "all", label: "All Residences" },
  { value: "buy", label: "For Sale" },
  { value: "invest", label: "Investment" },
  { value: "sold", label: "Sold Archive" },
] as const;

export function ListingsCatalog({
  listings,
}: {
  listings: PublicListingCardItem[];
}) {
  const [category, setCategory] = useQueryState("category", {
    defaultValue: "all",
    shallow: true,
  });
  const [query, setQuery] = useQueryState("q", {
    defaultValue: "",
    shallow: true,
  });
  const [propertyType, setPropertyType] = useQueryState("type", {
    defaultValue: "all",
    shallow: true,
  });

  const propertyTypes = useMemo(() => {
    const unique = new Set(listings.map((l) => l.propertyType).filter(Boolean));
    return Array.from(unique).sort();
  }, [listings]);

  const hasActiveFilters =
    category !== "all" || query.trim() !== "" || propertyType !== "all";

  const resetFilters = () => {
    void setCategory("all");
    void setQuery(null);
    void setPropertyType("all");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (propertyType !== "all" && item.propertyType !== propertyType) {
        return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.locationLabel.toLowerCase().includes(q) &&
        !item.propertyType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, listings, propertyType, query]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      {/* Editorial Title */}
      <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
            Curated Portfolio • {filtered.length}{" "}
            {filtered.length === 1 ? "Residence" : "Residences"}
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium text-foreground sm:text-5xl">
            Signature Residences
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Architectural homes and high-yield investment estates—each paired with
            high-resolution photography and video walkthroughs.
          </p>
        </div>

        <ActionButton text="Watch Video Tours" href="/tours" variant="primary" />
      </div>

      {/* Filter Bar */}
      <div className="mt-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((tab) => {
            const active = category === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => void setCategory(tab.value)}
                className={`rounded-sm border px-4 py-2 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.5}
            />
            <Input
              value={query}
              onChange={(e) => void setQuery(e.target.value || null)}
              placeholder="Search neighborhood or title..."
              aria-label="Search residences"
              className="h-10 rounded-sm pl-9 text-xs"
            />
          </div>

          {propertyTypes.length > 1 && (
            <select
              value={propertyType}
              onChange={(e) => void setPropertyType(e.target.value)}
              aria-label="Filter by property type"
              className="h-10 rounded-sm border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all">All Property Types</option>
              {propertyTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-10 rounded-sm px-3 text-[11px] tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
            >
              <RotateCcw className="mr-1.5 size-3.5" strokeWidth={1.25} />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="mt-14 flex flex-col items-center justify-center rounded-sm border border-dashed border-border py-20 text-center">
          <Building2 className="size-9 text-muted-foreground" strokeWidth={1} />
          <p className="mt-4 font-display text-2xl text-foreground">
            No Matching Residences
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Adjust your filters or browse the full curated collection.
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              className="mt-6 rounded-sm text-xs tracking-[0.16em] uppercase"
            >
              Show All Residences
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.45,
                delay: Math.min(idx * 0.05, 0.25),
                ease: EASINGS.editorialOut,
              }}
              className="group flex flex-col overflow-hidden rounded-sm border border-border bg-card transition-colors hover:border-foreground/35"
            >
              <Link
                href={`/listings/${item.slug}`}
                data-cursor="View Residence"
                className="relative aspect-[4/3] w-full overflow-hidden bg-muted"
              >
                {item.coverUrl ? (
                  <Image
                    src={item.coverUrl}
                    alt={item.title}
                    fill
                    loading={idx < 3 ? "eager" : "lazy"}
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Building2 className="size-8" strokeWidth={1} />
                  </div>
                )}

                <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                  <Badge className="rounded-none bg-media-stage/85 text-[10px] tracking-[0.16em] text-media-foreground uppercase backdrop-blur-sm">
                    {item.category === "invest"
                      ? "Investment"
                      : item.category === "sold"
                        ? "Sold"
                        : "For Sale"}
                  </Badge>
                </div>

                {item.reelCount > 0 && (
                  <span className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full border border-media-foreground/25 bg-media-stage/80 px-3 py-1 text-[10px] tracking-[0.16em] text-media-foreground uppercase backdrop-blur-md">
                    <Film className="size-3" strokeWidth={1.5} />
                    Video Tour
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                    {item.propertyType}
                  </span>
                  <span className="font-display text-lg font-medium text-foreground">
                    {formatListingPrice(item)}
                  </span>
                </div>

                <Link href={`/listings/${item.slug}`} className="mt-2 block">
                  <h2 className="font-display text-2xl leading-snug text-foreground transition-opacity group-hover:opacity-80">
                    {item.title}
                  </h2>
                </Link>

                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" strokeWidth={1.25} />
                  {item.locationLabel}
                </p>

                <div className="mt-6 flex items-center gap-5 border-t border-border pt-4 text-xs text-muted-foreground">
                  {item.bedrooms !== null && (
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble className="size-3.5" strokeWidth={1.25} />
                      {item.bedrooms} Beds
                    </span>
                  )}
                  {item.bathrooms !== null && (
                    <span className="inline-flex items-center gap-1.5">
                      <Bath className="size-3.5" strokeWidth={1.25} />
                      {item.bathrooms} Baths
                    </span>
                  )}
                  {item.areaSqm !== null && (
                    <span className="inline-flex items-center gap-1.5">
                      <Maximize2 className="size-3.5" strokeWidth={1.25} />
                      {item.areaSqm.toLocaleString()} m²
                    </span>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </section>
  );
}