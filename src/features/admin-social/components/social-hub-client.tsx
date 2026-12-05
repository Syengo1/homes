"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Building2,
  Eye,
  EyeOff,
  Film,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteSocialPostAction,
  linkSocialPostToListingAction,
  toggleSocialPostFlagsAction,
  unlinkSocialPostFromListingAction,
} from "../actions";

export interface AdminListingOption {
  id: string;
  title: string;
  locationLabel: string;
  status: string;
}

export interface AdminSocialPostItem {
  id: string;
  platform?: "tiktok" | "instagram" | "youtube";
  externalId: string;
  sourceUrl: string;
  title: string;
  caption: string;
  posterUrl: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  linkedListings: Array<{
    id: string;
    title: string;
    locationLabel: string;
    isPrimaryTour: boolean;
  }>;
}

interface SocialHubClientProps {
  posts: AdminSocialPostItem[];
  listings: AdminListingOption[];
}

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
};

export function SocialHubClient({ posts, listings }: SocialHubClientProps) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [selectedListingId, setSelectedListingId] = useState("");
  const [isPrimaryTour, setIsPrimaryTour] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleIngest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!url.trim()) {
      toast.error("Paste a TikTok, Instagram Reel, or YouTube Shorts URL first.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/oembed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          listingId: selectedListingId || null,
          isPrimaryTour,
          isFeatured,
          customTitle: customTitle.trim() || undefined,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        toast.error(payload.error || "Failed to import walkthrough video.");
        return;
      }

      toast.success(
        payload.metadata?.thumbnailCached
          ? "Walkthrough imported & poster cached."
          : "Walkthrough imported."
      );
      setUrl("");
      setCustomTitle("");
      setSelectedListingId("");
      router.refresh();
    } catch {
      toast.error("Network error while contacting media ingestion endpoint.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttachListing = (socialPostId: string, listingId: string) => {
    if (!listingId) return;
    startTransition(async () => {
      const res = await linkSocialPostToListingAction({
        socialPostId,
        listingId,
        isPrimaryTour: true,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Listing linked to video.");
        router.refresh();
      }
    });
  };

  const handleUnlinkListing = (socialPostId: string, listingId: string) => {
    startTransition(async () => {
      const res = await unlinkSocialPostFromListingAction({
        socialPostId,
        listingId,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Listing unlinked.");
        router.refresh();
      }
    });
  };

  const handleToggleFlag = (
    socialPostId: string,
    field: "isPublished" | "isFeatured",
    nextValue: boolean
  ) => {
    startTransition(async () => {
      const res = await toggleSocialPostFlagsAction({
        socialPostId,
        [field]: nextValue,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Video visibility updated.");
        router.refresh();
      }
    });
  };

  const handleDelete = (socialPostId: string) => {
    if (
      !window.confirm("Remove this video from the showroom and unlink photos?")
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deleteSocialPostAction(socialPostId);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Video removed.");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-medium tracking-[0.26em] text-muted-foreground uppercase">
            Creator Content Engine
          </p>
          <h1 className="mt-1 font-display text-3xl text-foreground sm:text-4xl">
            Social Media Hub
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Paste any @_purityhomes TikTok, Instagram Reel, or YouTube Shorts
            link to cache its cover art and link it directly to a residence.
          </p>
        </div>

        <Link
          href="/tours"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.16em] text-foreground uppercase underline-offset-4 hover:underline"
        >
          Preview Cinema
          <ArrowUpRight className="size-4" strokeWidth={1.25} />
        </Link>
      </div>

      {/* Paste-a-Link Ingestion Card */}
      <form
        onSubmit={handleIngest}
        className="rounded-sm border border-border bg-card p-6 sm:p-8"
      >
        <div className="mb-5 flex items-center gap-2">
          <Link2 className="size-4 text-muted-foreground" strokeWidth={1.5} />
          <h2 className="font-display text-xl text-foreground">
            Import Video Walkthrough
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            <Label
              htmlFor="social-url"
              className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase"
            >
              Social Video URL *
            </Label>
            <Input
              id="social-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.tiktok.com/@_purityhomes/video/..."
              className="h-11 rounded-sm"
            />
          </div>

          <div className="space-y-2 lg:col-span-3">
            <Label
              htmlFor="custom-title"
              className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase"
            >
              Editorial Title (Optional)
            </Label>
            <Input
              id="custom-title"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Auto-filled when available"
              className="h-11 rounded-sm"
            />
          </div>

          <div className="space-y-2 lg:col-span-4">
            <Label
              htmlFor="listing-select"
              className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase"
            >
              Link to Residence (Optional)
            </Label>
            <select
              id="listing-select"
              value={selectedListingId}
              onChange={(e) => setSelectedListingId(e.target.value)}
              className="flex h-11 w-full rounded-sm border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">— Editorial Reel (No Listing Yet) —</option>
              {listings.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.locationLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={isPrimaryTour}
                onChange={(e) => setIsPrimaryTour(e.target.checked)}
                className="size-4 rounded-sm border-input accent-primary"
              />
              Set as primary residence tour
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="size-4 rounded-sm border-input accent-primary"
              />
              Feature at top of /tours
            </label>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-10 rounded-sm px-6 text-xs tracking-[0.16em] uppercase"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  strokeWidth={1.5}
                />
                Fetching & Caching
              </>
            ) : (
              <>
                <Plus className="mr-1.5 size-4" strokeWidth={1.5} />
                Import Video
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Catalog Grid */}
      {posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-border py-16 text-center">
          <Film className="size-9 text-muted-foreground" strokeWidth={1} />
          <p className="mt-4 font-display text-2xl text-foreground">
            No Social Videos Imported Yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste your first walkthrough link above to populate the Reels
            Showroom.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {posts.map((post, idx) => {
              const linkedIds = new Set(post.linkedListings.map((l) => l.id));
              const availableListings = listings.filter(
                (l) => !linkedIds.has(l.id)
              );
              const platformLabel =
                PLATFORM_LABELS[post.platform ?? "tiktok"] ?? "Social";

              return (
                <motion.article
                  key={post.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="flex flex-col overflow-hidden rounded-sm border border-border bg-card"
                >
                  <div className="flex gap-4 p-4">
                    {/* 9:16 Cached Poster */}
                    <div className="relative aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-sm bg-media-stage">
                      {post.posterUrl ? (
                        <Image
                          src={post.posterUrl}
                          alt={post.title}
                          fill
                          loading={idx < 3 ? "eager" : "lazy"}
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-media-muted">
                          <Film className="size-5" strokeWidth={1.25} />
                        </div>
                      )}
                    </div>

                    {/* Details & Quick Controls */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={post.isPublished ? "default" : "secondary"}
                            className="rounded-none text-[10px] tracking-[0.14em] uppercase"
                          >
                            {post.isPublished ? "Live" : "Hidden"}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="rounded-none text-[10px] tracking-[0.14em] uppercase"
                          >
                            {platformLabel}
                          </Badge>
                          {post.isFeatured && (
                            <Badge
                              variant="outline"
                              className="rounded-none text-[10px] tracking-[0.14em] uppercase"
                            >
                              Featured
                            </Badge>
                          )}
                        </div>

                        <h3 className="mt-2 line-clamp-2 font-display text-lg leading-snug text-foreground">
                          {post.title}
                        </h3>
                        <p className="mt-1 truncate text-[11px] text-muted-foreground">
                          ID: {post.externalId}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={isPending}
                          onClick={() =>
                            handleToggleFlag(
                              post.id,
                              "isFeatured",
                              !post.isFeatured
                            )
                          }
                          title={
                            post.isFeatured
                              ? "Unfeature"
                              : "Feature on Showroom"
                          }
                          className="size-8 rounded-sm"
                        >
                          <Sparkles
                            className={`size-3.5 ${post.isFeatured ? "fill-current" : ""}`}
                            strokeWidth={1.5}
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={isPending}
                          onClick={() =>
                            handleToggleFlag(
                              post.id,
                              "isPublished",
                              !post.isPublished
                            )
                          }
                          title={
                            post.isPublished ? "Hide from public" : "Publish"
                          }
                          className="size-8 rounded-sm"
                        >
                          {post.isPublished ? (
                            <Eye className="size-3.5" strokeWidth={1.5} />
                          ) : (
                            <EyeOff className="size-3.5" strokeWidth={1.5} />
                          )}
                        </Button>
                        <a
                          href={post.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open on ${platformLabel}`}
                          className="inline-flex size-8 items-center justify-center rounded-sm border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() => handleDelete(post.id)}
                          title="Delete video"
                          className="ml-auto size-8 rounded-sm text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Linked Listings Footer */}
                  <div className="mt-auto space-y-3 border-t border-border bg-muted/35 p-4">
                    <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
                      <Building2 className="size-3" strokeWidth={1.5} />
                      Linked Residences
                    </span>

                    {post.linkedListings.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {post.linkedListings.map((linked) => (
                          <span
                            key={linked.id}
                            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                          >
                            <Link
                              href={`/admin/listings/${linked.id}`}
                              className="max-w-[160px] truncate hover:underline"
                            >
                              {linked.title}
                            </Link>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                handleUnlinkListing(post.id, linked.id)
                              }
                              aria-label={`Unlink ${linked.title}`}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <X className="size-3" strokeWidth={1.5} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    {availableListings.length > 0 && (
                      <select
                        defaultValue=""
                        disabled={isPending}
                        onChange={(e) => {
                          const value = e.target.value;
                          e.target.value = "";
                          handleAttachListing(post.id, value);
                        }}
                        aria-label={`Attach a listing to ${post.title}`}
                        className="flex h-9 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        <option value="">+ Attach to a residence...</option>
                        {availableListings.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title} — {l.locationLabel}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}