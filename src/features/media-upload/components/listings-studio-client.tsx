"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Film,
  ImageIcon,
  MapPin,
  Pencil,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ListingFormDialog,
  type EditableListingData,
} from "./listing-form-dialog";
import { updateListingStatusAction } from "../actions";

export interface AdminListingRow extends EditableListingData {
  coverUrl: string | null;
  photoCount: number;
  reelCount: number;
}

export function ListingsStudioClient({
  listings,
}: {
  listings: AdminListingRow[];
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingListing, setEditingListing] =
    useState<EditableListingData | null>(null);
  const [isPending, startTransition] = useTransition();

  const openCreate = () => {
    setEditingListing(null);
    setDialogOpen(true);
  };

  const openEdit = (item: AdminListingRow) => {
    setEditingListing(item);
    setDialogOpen(true);
  };

  const handleTogglePublish = (listing: AdminListingRow) => {
    const nextStatus = listing.status === "published" ? "draft" : "published";
    startTransition(async () => {
      const res = await updateListingStatusAction({
        listingId: listing.id,
        status: nextStatus,
      });
      if (res.error) toast.error(res.error);
      else {
        toast.success(`Listing marked as ${nextStatus}.`);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-medium tracking-[0.26em] text-muted-foreground uppercase">
            Portfolio Management
          </p>
          <h1 className="mt-1 font-display text-3xl text-foreground sm:text-4xl">
            Residences & Media
          </h1>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="rounded-sm text-xs tracking-[0.16em] uppercase"
        >
          <Plus className="mr-1.5 size-4" strokeWidth={1.5} />
          New Residence
        </Button>
      </div>

      {listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-border py-16 text-center">
          <Building2 className="size-9 text-muted-foreground" strokeWidth={1} />
          <p className="mt-4 font-display text-2xl text-foreground">
            Create Your First Residence
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a property to upload compressed galleries and tag TikTok tours.
          </p>
          <Button
            type="button"
            onClick={openCreate}
            className="mt-6 rounded-sm text-xs tracking-[0.16em] uppercase"
          >
            <Plus className="mr-1.5 size-4" strokeWidth={1.5} />
            Add Residence
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((item, idx) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-sm border border-border bg-card"
            >
              <div className="relative aspect-[16/10] w-full bg-muted">
                {item.coverUrl ? (
                  <Image
                    src={item.coverUrl}
                    alt={item.title}
                    fill
                    loading={idx < 3 ? "eager" : "lazy"}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <ImageIcon className="size-8" strokeWidth={1} />
                  </div>
                )}

                <div className="absolute top-3 left-3 flex gap-1.5">
                  <Badge
                    variant={item.status === "published" ? "default" : "secondary"}
                    className="rounded-none text-[10px] tracking-[0.14em] uppercase"
                  >
                    {item.status}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-none bg-background/85 text-[10px] tracking-[0.14em] uppercase backdrop-blur-sm"
                  >
                    {item.category}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-2xl leading-snug text-foreground">
                  {item.title}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" strokeWidth={1.25} />
                  {item.locationLabel}
                </p>

                <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="size-3.5" strokeWidth={1.25} />
                    {item.photoCount} photos
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Film className="size-3.5" strokeWidth={1.25} />
                    {item.reelCount} reels
                  </span>
                </div>

                <div className="mt-6 flex items-center gap-2 border-t border-border pt-4">
                  <Link
                    href={`/admin/listings/${item.id}`}
                    className={cn(
                      buttonVariants({ size: "sm" }),
                      "flex-1 rounded-sm text-[11px] tracking-[0.14em] uppercase"
                    )}
                  >
                    Media & Videos
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.title}`}
                    title="Edit residence details"
                    className="size-8 rounded-sm"
                  >
                    <Pencil className="size-3.5" strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleTogglePublish(item)}
                    className="rounded-sm text-[11px] tracking-[0.14em] uppercase"
                  >
                    {item.status === "published" ? "Draft" : "Publish"}
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ListingFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingListing}
        onSuccess={({ id, mode }) => {
          if (mode === "create") {
            router.push(`/admin/listings/${id}`);
          } else {
            router.refresh();
          }
        }}
      />
    </div>
  );
}