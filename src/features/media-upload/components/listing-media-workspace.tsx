"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Film,
  Globe,
  Link2,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { unlinkSocialPostFromListingAction } from "@/features/admin-social/actions";
import {
  ListingFormDialog,
  type EditableListingData,
} from "./listing-form-dialog";
import { MediaDropzone } from "./media-dropzone";
import {
  SortablePhotoGrid,
  type AdminPhotoItem,
  type VisualReelOption,
} from "./sortable-photo-grid";
import { deleteListingAction, updateListingStatusAction } from "../actions";

export interface LinkedReelPreview extends VisualReelOption {
  sourceUrl: string;
  platform: string;
  isPrimaryTour: boolean;
}

interface ListingMediaWorkspaceProps {
  listing: EditableListingData & { slug: string };
  photos: AdminPhotoItem[];
  reels: VisualReelOption[];
  linkedReels?: LinkedReelPreview[];
}

export function ListingMediaWorkspace({
  listing,
  photos,
  reels,
  linkedReels = [],
}: ListingMediaWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [socialUrl, setSocialUrl] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  const togglePublish = () => {
    const nextStatus = listing.status === "published" ? "draft" : "published";
    startTransition(async () => {
      const res = await updateListingStatusAction({
        listingId: listing.id,
        status: nextStatus,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success(
          nextStatus === "published"
            ? "Residence is now live."
            : "Residence moved to drafts."
        );
        router.refresh();
      }
    });
  };

  const handleDeleteResidence = () => {
    if (
      !window.confirm(
        `Permanently delete "${listing.title}" and all of its uploaded photos?`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteListingAction(listing.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Residence deleted.");
      router.push("/admin/listings");
    });
  };

  const handleQuickSocialImport = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!socialUrl.trim()) {
      toast.error("Paste a TikTok, Instagram, or YouTube URL first.");
      return;
    }

    setIsImporting(true);
    try {
      const response = await fetch("/api/oembed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: socialUrl.trim(),
          listingId: listing.id,
          isPrimaryTour: linkedReels.length === 0,
          customTitle: customTitle.trim() || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        toast.error(payload.error || "Failed to link video.");
        return;
      }

      toast.success("Video tour imported and linked to this residence.");
      setSocialUrl("");
      setCustomTitle("");
      router.refresh();
    } catch {
      toast.error("Network error while importing social link.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleUnlinkReel = (socialPostId: string) => {
    startTransition(async () => {
      const res = await unlinkSocialPostFromListingAction({
        listingId: listing.id,
        socialPostId,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Video unlinked from this residence.");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end">
        <div>
          <Link
            href="/admin/listings"
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" strokeWidth={1.25} />
            All Residences
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl text-foreground sm:text-4xl">
              {listing.title}
            </h1>
            <Badge
              variant={listing.status === "published" ? "default" : "secondary"}
              className="rounded-none text-[10px] tracking-[0.16em] uppercase"
            >
              {listing.status}
            </Badge>
            <Badge
              variant="outline"
              className="rounded-none text-[10px] tracking-[0.16em] uppercase"
            >
              {listing.category}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {listing.locationLabel} • Edit specifications, manage TikTok/social
            tours, upload photos, and tag images to videos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditOpen(true)}
            className="rounded-sm text-xs tracking-[0.14em] uppercase"
          >
            <Pencil className="mr-1.5 size-3.5" strokeWidth={1.5} />
            Edit Details
          </Button>

          {listing.status === "published" && (
            <Link
              href={`/listings/${listing.slug}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border px-3.5 text-xs tracking-[0.14em] text-foreground uppercase transition-colors hover:bg-muted"
            >
              View Live
              <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
            </Link>
          )}

          <Button
            type="button"
            variant={listing.status === "published" ? "outline" : "default"}
            disabled={isPending}
            onClick={togglePublish}
            className="rounded-sm text-xs tracking-[0.14em] uppercase"
          >
            {listing.status === "published" ? (
              <>
                <Lock className="mr-1.5 size-3.5" strokeWidth={1.5} />
                Move to Draft
              </>
            ) : (
              <>
                <Globe className="mr-1.5 size-3.5" strokeWidth={1.5} />
                Publish
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isPending}
            onClick={handleDeleteResidence}
            aria-label="Delete residence"
            title="Delete residence"
            className="size-9 rounded-sm text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" strokeWidth={1.5} />
          </Button>
        </div>
      </div>

      {/* Inline Social Media / TikTok Walkthrough Linker */}
      <section className="rounded-sm border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="size-4 text-muted-foreground" strokeWidth={1.5} />
            <h2 className="font-display text-xl text-foreground">
              Linked Social Walkthroughs (TikTok / Instagram / YouTube)
            </h2>
          </div>
          <Link
            href="/admin/social-hub"
            className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase underline-offset-4 hover:text-foreground hover:underline"
          >
            Open Full Social Hub
          </Link>
        </div>

        <form
          onSubmit={handleQuickSocialImport}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_240px_auto]"
        >
          <Input
            type="url"
            required
            value={socialUrl}
            onChange={(e) => setSocialUrl(e.target.value)}
            placeholder="Paste TikTok, Instagram Reel, or YouTube Shorts link..."
            className="h-10 rounded-sm"
          />
          <Input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Optional tour title"
            className="h-10 rounded-sm"
          />
          <Button
            type="submit"
            disabled={isImporting}
            className="h-10 rounded-sm px-5 text-xs tracking-[0.14em] uppercase"
          >
            {isImporting ? (
              <>
                <Loader2 className="mr-1.5 size-3.5 animate-spin" strokeWidth={1.5} />
                Linking
              </>
            ) : (
              <>
                <Plus className="mr-1.5 size-3.5" strokeWidth={1.5} />
                Add Video
              </>
            )}
          </Button>
        </form>

        {linkedReels.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {linkedReels.map((reel) => (
              <div
                key={reel.id}
                className="flex items-center gap-3 rounded-sm border border-border bg-background p-2.5"
              >
                <div className="relative aspect-[9/14] w-10 shrink-0 overflow-hidden rounded-[2px] bg-media-stage">
                  {reel.posterUrl ? (
                    <Image
                      src={reel.posterUrl}
                      alt={reel.title}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-media-muted">
                      <Film className="size-3.5" strokeWidth={1.25} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {reel.title}
                  </p>
                  <p className="mt-0.5 text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                    {reel.platform}
                    {reel.isPrimaryTour ? " • Primary Tour" : ""}
                  </p>
                </div>

                <a
                  href={reel.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${reel.title}`}
                  className="p-1 text-muted-foreground hover:text-foreground"
                >
                  <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
                </a>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleUnlinkReel(reel.id)}
                  aria-label={`Unlink ${reel.title}`}
                  className="p-1 text-muted-foreground hover:text-destructive"
                >
                  <X className="size-3.5" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <MediaDropzone
        listingId={listing.id}
        listingTitle={listing.title}
        onUploadComplete={() => router.refresh()}
      />

      <SortablePhotoGrid
        listingId={listing.id}
        initialPhotos={photos}
        reels={reels}
      />

      {/* Prefilled Edit Residence Dialog */}
      <ListingFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialData={listing}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}