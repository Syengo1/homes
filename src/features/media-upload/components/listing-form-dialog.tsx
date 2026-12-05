// src/features/media-upload/components/listing-form-dialog.tsx
"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createListingAction, updateListingAction } from "../actions";

export interface EditableListingData {
  id: string;
  title: string;
  headline: string | null;
  category: "buy" | "invest" | "sold";
  propertyType: string;
  locationLabel: string;
  neighborhood: string | null;
  city: string;
  price: number | null;
  currency: string;
  priceOnRequest: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqm: number | null;
  plotSizeLabel: string | null;
  description: string;
  status: "draft" | "published" | "archived";
  isFeatured: boolean;
}

interface ListingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: EditableListingData | null;
  onSuccess?: (result: { id: string; mode: "create" | "edit" }) => void;
}

function ListingFormBody({
  initialData,
  onClose,
  onSuccess,
}: {
  initialData?: EditableListingData | null;
  onClose: () => void;
  onSuccess?: (result: { id: string; mode: "create" | "edit" }) => void;
}) {
  const isEdit = Boolean(initialData);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [headline, setHeadline] = useState(initialData?.headline ?? "");
  const [locationLabel, setLocationLabel] = useState(
    initialData?.locationLabel ?? ""
  );
  const [neighborhood, setNeighborhood] = useState(
    initialData?.neighborhood ?? ""
  );
  const [city, setCity] = useState(initialData?.city ?? "Nairobi");
  const [propertyType, setPropertyType] = useState(
    initialData?.propertyType ?? "Villa"
  );
  const [category, setCategory] = useState<"buy" | "invest" | "sold">(
    initialData?.category ?? "buy"
  );
  const [status, setStatus] = useState<"draft" | "published" | "archived">(
    initialData?.status ?? "draft"
  );
  const [currency, setCurrency] = useState(initialData?.currency ?? "KES");
  const [price, setPrice] = useState(
    initialData?.price !== null && initialData?.price !== undefined
      ? String(initialData.price)
      : ""
  );
  const [priceOnRequest, setPriceOnRequest] = useState(
    initialData?.priceOnRequest ?? false
  );
  const [bedrooms, setBedrooms] = useState(
    initialData?.bedrooms !== null && initialData?.bedrooms !== undefined
      ? String(initialData.bedrooms)
      : ""
  );
  const [bathrooms, setBathrooms] = useState(
    initialData?.bathrooms !== null && initialData?.bathrooms !== undefined
      ? String(initialData.bathrooms)
      : ""
  );
  const [areaSqm, setAreaSqm] = useState(
    initialData?.areaSqm !== null && initialData?.areaSqm !== undefined
      ? String(initialData.areaSqm)
      : ""
  );
  const [plotSizeLabel, setPlotSizeLabel] = useState(
    initialData?.plotSizeLabel ?? ""
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [isFeatured, setIsFeatured] = useState(
    initialData?.isFeatured ?? false
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      title,
      headline: headline || null,
      locationLabel,
      neighborhood: neighborhood || null,
      city: city || "Nairobi",
      propertyType,
      category,
      status,
      currency,
      price: !priceOnRequest && price !== "" ? Number(price) : null,
      priceOnRequest: priceOnRequest || price === "",
      bedrooms: bedrooms !== "" ? Number(bedrooms) : null,
      bathrooms: bathrooms !== "" ? Number(bathrooms) : null,
      areaSqm: areaSqm !== "" ? Number(areaSqm) : null,
      plotSizeLabel: plotSizeLabel || null,
      description,
      isFeatured,
    };

    startTransition(async () => {
      if (isEdit && initialData) {
        const res = await updateListingAction({
          listingId: initialData.id,
          data: payload,
        });

        if (res.error) {
          toast.error(res.error);
          return;
        }

        toast.success("Residence details updated.");
        onClose();
        onSuccess?.({ id: initialData.id, mode: "edit" });
      } else {
        const res = await createListingAction(payload);
        if (res.error || !res.id) {
          toast.error(res.error ?? "Failed to create residence.");
          return;
        }

        toast.success("Residence created. Add photos & video tours next.");
        onClose();
        onSuccess?.({ id: res.id, mode: "create" });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <Label htmlFor="listing-title" className="text-[11px] uppercase">
          Residence Title *
        </Label>
        <Input
          id="listing-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="The Karen Glass Villa"
          className="rounded-sm"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="listing-headline" className="text-[11px] uppercase">
          Editorial Subtitle (Optional)
        </Label>
        <Input
          id="listing-headline"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          placeholder="Double-height glass pavilion overlooking indigenous gardens"
          className="rounded-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="listing-location" className="text-[11px] uppercase">
            Display Location *
          </Label>
          <Input
            id="listing-location"
            required
            value={locationLabel}
            onChange={(e) => setLocationLabel(e.target.value)}
            placeholder="Karen, Nairobi"
            className="rounded-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="listing-type" className="text-[11px] uppercase">
            Property Type *
          </Label>
          <Input
            id="listing-type"
            required
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            placeholder="Villa, Penthouse, Townhouse"
            className="rounded-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="listing-neighborhood" className="text-[11px] uppercase">
            Neighborhood
          </Label>
          <Input
            id="listing-neighborhood"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            placeholder="Karen"
            className="rounded-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="listing-city" className="text-[11px] uppercase">
            City
          </Label>
          <Input
            id="listing-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Nairobi"
            className="rounded-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="listing-plot" className="text-[11px] uppercase">
            Plot Size
          </Label>
          <Input
            id="listing-plot"
            value={plotSizeLabel}
            onChange={(e) => setPlotSizeLabel(e.target.value)}
            placeholder="0.5 Acre"
            className="rounded-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="listing-category" className="text-[11px] uppercase">
            Category
          </Label>
          <select
            id="listing-category"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as "buy" | "invest" | "sold")
            }
            className="flex h-9 w-full rounded-sm border border-input bg-background px-2.5 text-sm"
          >
            <option value="buy">For Sale</option>
            <option value="invest">Investment</option>
            <option value="sold">Sold</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="listing-status" className="text-[11px] uppercase">
            Visibility
          </Label>
          <select
            id="listing-status"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "draft" | "published" | "archived")
            }
            className="flex h-9 w-full rounded-sm border border-input bg-background px-2.5 text-sm"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="listing-currency" className="text-[11px] uppercase">
            Currency
          </Label>
          <select
            id="listing-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="flex h-9 w-full rounded-sm border border-input bg-background px-2.5 text-sm"
          >
            <option value="KES">KES</option>
            <option value="USD">USD</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="listing-price" className="text-[11px] uppercase">
            Price
          </Label>
          <Input
            id="listing-price"
            type="number"
            min="0"
            disabled={priceOnRequest}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={priceOnRequest ? "On Request" : "85000000"}
            className="rounded-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="listing-beds" className="text-[11px] uppercase">
            Bedrooms
          </Label>
          <Input
            id="listing-beds"
            type="number"
            min="0"
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            className="rounded-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="listing-baths" className="text-[11px] uppercase">
            Bathrooms
          </Label>
          <Input
            id="listing-baths"
            type="number"
            step="0.5"
            min="0"
            value={bathrooms}
            onChange={(e) => setBathrooms(e.target.value)}
            className="rounded-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="listing-area" className="text-[11px] uppercase">
            Area (m²)
          </Label>
          <Input
            id="listing-area"
            type="number"
            min="0"
            value={areaSqm}
            onChange={(e) => setAreaSqm(e.target.value)}
            className="rounded-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="listing-desc" className="text-[11px] uppercase">
          Editorial Description
        </Label>
        <Textarea
          id="listing-desc"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Highlight architectural finishes, private amenities, and investment yield..."
          className="rounded-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-6 pt-1">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
          <input
            type="checkbox"
            checked={priceOnRequest}
            onChange={(e) => setPriceOnRequest(e.target.checked)}
            className="size-4 rounded-sm border-input accent-primary"
          />
          Price Upon Request
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="size-4 rounded-sm border-input accent-primary"
          />
          Feature at top of portfolio
        </label>
      </div>

      <div className="flex justify-end gap-2.5 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isPending}
          className="rounded-sm text-xs tracking-[0.14em] uppercase"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="rounded-sm px-6 text-xs tracking-[0.16em] uppercase"
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" strokeWidth={1.5} />
              {isEdit ? "Saving Changes" : "Creating Residence"}
            </>
          ) : isEdit ? (
            "Save Changes"
          ) : (
            "Create & Upload Media"
          )}
        </Button>
      </div>
    </form>
  );
}

export function ListingFormDialog({
  open,
  onOpenChange,
  initialData,
  onSuccess,
}: ListingFormDialogProps) {
  const isEdit = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto rounded-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {isEdit ? "Edit Residence Details" : "New Luxury Residence"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update pricing, specifications, visibility, or architectural narrative."
              : "Create the listing dossier first, then upload compressed photos and link TikTok tours."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ListingFormBody
            key={initialData?.id ?? "create"}
            initialData={initialData}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}