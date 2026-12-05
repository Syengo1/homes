// src/features/media-upload/components/sortable-photo-grid.tsx
"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  Film,
  GripVertical,
  Link2,
  Loader2,
  Plus,
  Star,
  Trash2,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  deleteListingMediaAction,
  reorderListingMediaAction,
  setCoverMediaAction,
  updateListingMediaMetaAction,
} from "../actions";

export interface AdminPhotoItem {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
  isCover: boolean;
  linkedSocialPostId: string | null;
}

export interface VisualReelOption {
  id: string;
  title: string;
  posterUrl: string | null;
  externalId: string;
}

interface SortablePhotoGridProps {
  listingId: string;
  initialPhotos: AdminPhotoItem[];
  reels: VisualReelOption[];
}

function SortablePhotoCard({
  photo,
  index,
  linkedReel,
  disabled,
  onSetCover,
  onOpenReelPicker,
  onSaveAlt,
  onDelete,
}: {
  photo: AdminPhotoItem;
  index: number;
  linkedReel: VisualReelOption | null;
  disabled: boolean;
  onSetCover: () => void;
  onOpenReelPicker: () => void;
  onSaveAlt: (alt: string) => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: photo.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex flex-col overflow-hidden rounded-sm border bg-card transition-shadow ${
        isDragging ? "border-primary shadow-xl" : "border-border"
      }`}
    >
      {/* Image Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        <Image
          src={photo.url}
          alt={photo.altText}
          fill
          loading={index < 2 ? "eager" : "lazy"}
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
        />

        {/* Drag Handle + Status Badges */}
        <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-2">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder photo"
            className="flex size-8 cursor-grab items-center justify-center rounded-sm border border-media-foreground/20 bg-media-stage/75 text-media-foreground backdrop-blur-sm active:cursor-grabbing"
          >
            <GripVertical className="size-4" strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-1.5">
            {photo.isCover && (
              <Badge className="rounded-none bg-media-foreground text-[10px] tracking-[0.14em] text-media-stage uppercase">
                Cover
              </Badge>
            )}
            {linkedReel && (
              <Badge className="rounded-none border border-media-foreground/25 bg-media-stage/80 text-[10px] tracking-[0.12em] text-media-foreground uppercase backdrop-blur-sm">
                <Film className="mr-1 size-3" strokeWidth={1.5} />
                Tagged
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Metadata & Visual Tagging Controls */}
      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <Input
          key={photo.altText}
          defaultValue={photo.altText}
          onBlur={(e) => {
            const trimmed = e.target.value.trim();
            if (trimmed !== photo.altText) {
              onSaveAlt(trimmed);
            }
          }}
          aria-label="Photo alt description"
          placeholder="Describe room or architectural detail..."
          className="h-8 rounded-sm text-xs"
        />

        {/* Linked TikTok Reel Visual Chip */}
        <button
          type="button"
          disabled={disabled}
          onClick={onOpenReelPicker}
          className="flex w-full items-center gap-2.5 rounded-sm border border-border bg-muted/40 p-2 text-left transition-colors hover:border-foreground/40 hover:bg-muted"
        >
          {linkedReel?.posterUrl ? (
            <div className="relative aspect-[9/14] w-7 shrink-0 overflow-hidden rounded-[2px] bg-media-stage">
              <Image
                src={linkedReel.posterUrl}
                alt={linkedReel.title}
                fill
                sizes="28px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex size-7 shrink-0 items-center justify-center rounded-[2px] border border-border bg-background text-muted-foreground">
              <Film className="size-3.5" strokeWidth={1.5} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-medium text-foreground">
              {linkedReel ? linkedReel.title : "Tag to TikTok Video"}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {linkedReel
                ? "Click to change, paste link, or unlink"
                : "Paste link or pick a walkthrough"}
            </p>
          </div>
        </button>

        {/* Bottom Actions */}
        <div className="mt-auto flex items-center justify-between border-t border-border pt-2.5">
          <Button
            type="button"
            variant={photo.isCover ? "secondary" : "ghost"}
            size="sm"
            disabled={disabled || photo.isCover}
            onClick={onSetCover}
            className="h-7 rounded-sm px-2 text-[10px] tracking-[0.14em] uppercase"
          >
            <Star
              className={`mr-1 size-3 ${photo.isCover ? "fill-current" : ""}`}
              strokeWidth={1.5}
            />
            {photo.isCover ? "Cover Image" : "Make Cover"}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            onClick={onDelete}
            aria-label="Delete photo"
            className="size-7 rounded-sm text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" strokeWidth={1.5} />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SortablePhotoGrid({
  listingId,
  initialPhotos,
  reels,
}: SortablePhotoGridProps) {
  const router = useRouter();
  const [optimisticOrder, setOptimisticOrder] = useState<{
    base: AdminPhotoItem[];
    items: AdminPhotoItem[];
  } | null>(null);
  const [taggingPhotoId, setTaggingPhotoId] = useState<string | null>(null);
  const [directUrl, setDirectUrl] = useState("");
  const [directTitle, setDirectTitle] = useState("");
  const [isImportingDirect, setIsImportingDirect] = useState(false);
  const [isPending, startTransition] = useTransition();

  const photos =
    optimisticOrder && optimisticOrder.base === initialPhotos
      ? optimisticOrder.items
      : initialPhotos;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const reelById = new Map(reels.map((r) => [r.id, r]));
  const activeTaggingPhoto =
    photos.find((p) => p.id === taggingPhotoId) ?? null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = photos.findIndex((p) => p.id === active.id);
    const newIndex = photos.findIndex((p) => p.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(photos, oldIndex, newIndex);
    setOptimisticOrder({ base: initialPhotos, items: reordered });

    startTransition(async () => {
      const res = await reorderListingMediaAction({
        listingId,
        orderedIds: reordered.map((p) => p.id),
      });
      if (res.error) {
        toast.error(res.error);
        setOptimisticOrder(null);
      } else {
        toast.success("Gallery order saved.");
        router.refresh();
      }
    });
  };

  const handleTagSelection = (socialPostId: string | null) => {
    if (!activeTaggingPhoto) return;
    const targetId = activeTaggingPhoto.id;
    setTaggingPhotoId(null);

    startTransition(async () => {
      const res = await updateListingMediaMetaAction({
        listingId,
        mediaId: targetId,
        linkedSocialPostId: socialPostId,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success(
          socialPostId
            ? "Photo tagged to video walkthrough."
            : "Video tag removed."
        );
        router.refresh();
      }
    });
  };

  const handleDirectLinkAndTag = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!activeTaggingPhoto) return;
    if (!directUrl.trim()) {
      toast.error("Paste a TikTok, Instagram, or YouTube URL first.");
      return;
    }

    setIsImportingDirect(true);
    try {
      const response = await fetch("/api/oembed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: directUrl.trim(),
          listingId,
          isPrimaryTour: reels.length === 0,
          customTitle: directTitle.trim() || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.post?.id) {
        toast.error(payload.error || "Could not import social video.");
        return;
      }

      const tagRes = await updateListingMediaMetaAction({
        listingId,
        mediaId: activeTaggingPhoto.id,
        linkedSocialPostId: payload.post.id,
      });

      if (tagRes.error) {
        toast.error(tagRes.error);
        return;
      }

      toast.success("Video imported, linked to residence, and tagged to photo.");
      setDirectUrl("");
      setDirectTitle("");
      setTaggingPhotoId(null);
      router.refresh();
    } catch {
      toast.error("Network error while importing social link.");
    } finally {
      setIsImportingDirect(false);
    }
  };

  if (photos.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No photos uploaded for this residence yet.
      </p>
    );
  }

  return (
    <>
      <DndContext
        id={`listing-media-dnd-${listingId}`}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={photos.map((p) => p.id)}
          strategy={rectSortingStrategy}
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {photos.map((photo, index) => (
              <SortablePhotoCard
                key={photo.id}
                photo={photo}
                index={index}
                linkedReel={
                  photo.linkedSocialPostId
                    ? (reelById.get(photo.linkedSocialPostId) ?? null)
                    : null
                }
                disabled={isPending}
                onSetCover={() =>
                  startTransition(async () => {
                    const res = await setCoverMediaAction({
                      listingId,
                      mediaId: photo.id,
                    });
                    if (res.error) toast.error(res.error);
                    else {
                      toast.success("Cover image updated.");
                      router.refresh();
                    }
                  })
                }
                onOpenReelPicker={() => setTaggingPhotoId(photo.id)}
                onSaveAlt={(altText) =>
                  startTransition(async () => {
                    const res = await updateListingMediaMetaAction({
                      listingId,
                      mediaId: photo.id,
                      altText,
                    });
                    if (res.error) toast.error(res.error);
                    else toast.success("Alt text saved.");
                  })
                }
                onDelete={() => {
                  if (!window.confirm("Permanently delete this photo?")) return;
                  startTransition(async () => {
                    const res = await deleteListingMediaAction({
                      listingId,
                      mediaId: photo.id,
                    });
                    if (res.error) toast.error(res.error);
                    else {
                      toast.success("Photo removed.");
                      router.refresh();
                    }
                  });
                }}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Visual TikTok Reel Picker + Direct Paste Dialog */}
      <Dialog
        open={Boolean(activeTaggingPhoto)}
        onOpenChange={(open) => {
          if (!open) {
            setTaggingPhotoId(null);
            setDirectUrl("");
            setDirectTitle("");
          }
        }}
      >
        <DialogContent className="max-h-[88dvh] max-w-2xl overflow-y-auto rounded-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              Tag Photo to TikTok Walkthrough
            </DialogTitle>
            <DialogDescription>
              Paste a TikTok, Instagram Reel, or YouTube Shorts link directly
              below, or choose from your existing walkthrough library.
            </DialogDescription>
          </DialogHeader>

          {/* Direct One-Step Paste & Tag Form */}
          <form
            onSubmit={handleDirectLinkAndTag}
            className="space-y-3 rounded-sm border border-border bg-muted/35 p-4"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-foreground uppercase">
              <Link2 className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
              Paste New Video Link Directly
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_180px]">
              <Input
                type="url"
                required
                value={directUrl}
                onChange={(e) => setDirectUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@_purityhomes/video/..."
                className="h-9 rounded-sm bg-background text-xs"
              />
              <Input
                type="text"
                value={directTitle}
                onChange={(e) => setDirectTitle(e.target.value)}
                placeholder="Optional title"
                className="h-9 rounded-sm bg-background text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {activeTaggingPhoto?.linkedSocialPostId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isImportingDirect || isPending}
                  onClick={() => handleTagSelection(null)}
                  className="h-8 rounded-sm text-[11px] tracking-[0.12em] uppercase"
                >
                  <Unlink className="mr-1.5 size-3.5" strokeWidth={1.5} />
                  Remove Current Tag
                </Button>
              ) : (
                <span className="text-[11px] text-muted-foreground">
                  Auto-caches cover art & attaches to this residence
                </span>
              )}

              <Button
                type="submit"
                size="sm"
                disabled={isImportingDirect}
                className="h-8 rounded-sm px-4 text-[11px] tracking-[0.14em] uppercase"
              >
                {isImportingDirect ? (
                  <>
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" strokeWidth={1.5} />
                    Linking...
                  </>
                ) : (
                  <>
                    <Plus className="mr-1.5 size-3.5" strokeWidth={1.5} />
                    Link & Tag Photo
                  </>
                )}
              </Button>
            </div>
          </form>

          {reels.length > 0 && (
            <>
              <div className="flex items-center gap-3 pt-1">
                <Separator className="flex-1" />
                <span className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  Or Choose Existing Video
                </span>
                <Separator className="flex-1" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {reels.map((reel) => {
                  const isSelected =
                    activeTaggingPhoto?.linkedSocialPostId === reel.id;
                  return (
                    <button
                      key={reel.id}
                      type="button"
                      disabled={isImportingDirect || isPending}
                      onClick={() => handleTagSelection(reel.id)}
                      className={`group relative overflow-hidden rounded-sm border text-left transition-all ${
                        isSelected
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border hover:border-foreground/50"
                      }`}
                    >
                      <div className="relative aspect-[9/14] w-full bg-media-stage">
                        {reel.posterUrl ? (
                          <Image
                            src={reel.posterUrl}
                            alt={reel.title}
                            fill
                            sizes="180px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-media-muted">
                            <Film className="size-6" strokeWidth={1.25} />
                          </div>
                        )}

                        {isSelected && (
                          <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-media-foreground text-media-stage">
                            <Check className="size-3.5" strokeWidth={2} />
                          </span>
                        )}
                      </div>

                      <div className="p-2.5">
                        <p className="line-clamp-2 text-xs font-medium text-foreground">
                          {reel.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}