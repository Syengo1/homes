// src/features/media-upload/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { verifyAdminAction } from "@/lib/auth/security";

export const listingFormSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(140),
  headline: z.string().trim().max(200).optional().nullable(),
  category: z.enum(["buy", "invest", "sold"]).default("buy"),
  propertyType: z.string().trim().min(2, "Property type is required.").max(60),
  locationLabel: z.string().trim().min(2, "Location is required.").max(120),
  neighborhood: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().max(80).default("Nairobi"),
  price: z.number().nonnegative().nullable().optional(),
  currency: z.string().trim().min(3).max(6).default("KES"),
  priceOnRequest: z.boolean().default(false),
  bedrooms: z.number().int().min(0).max(50).nullable().optional(),
  bathrooms: z.number().min(0).max(50).nullable().optional(),
  areaSqm: z.number().min(0).nullable().optional(),
  plotSizeLabel: z.string().trim().max(80).optional().nullable(),
  description: z.string().max(5000).default(""),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  isFeatured: z.boolean().default(false),
});

export type ListingFormPayload = z.infer<typeof listingFormSchema>;

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "residence"}-${suffix}`;
}

export async function createListingAction(payload: ListingFormPayload) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = listingFormSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid listing details." };
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("listings")
    .insert({
      slug: slugify(d.title),
      title: d.title,
      headline: d.headline || null,
      category: d.category,
      property_type: d.propertyType,
      location_label: d.locationLabel,
      neighborhood: d.neighborhood || null,
      city: d.city || "Nairobi",
      price: d.priceOnRequest ? null : (d.price ?? null),
      currency: d.currency,
      price_on_request: d.priceOnRequest,
      bedrooms: d.bedrooms ?? null,
      bathrooms: d.bathrooms ?? null,
      area_sqm: d.areaSqm ?? null,
      plot_size_label: d.plotSizeLabel || null,
      description: d.description,
      status: d.status,
      is_featured: d.isFeatured,
      ...(d.status === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not create listing." };
  }

  revalidatePath("/admin/listings");
  revalidatePath("/listings");
  return { ok: true, id: data.id };
}

export async function updateListingAction(input: {
  listingId: string;
  data: ListingFormPayload;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const idCheck = z.string().uuid().safeParse(input.listingId);
  if (!idCheck.success) return { error: "Invalid listing identifier." };

  const parsed = listingFormSchema.safeParse(input.data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid listing details." };
  }

  const d = parsed.data;
  const { data: updated, error } = await auth.supabase
    .from("listings")
    .update({
      title: d.title,
      headline: d.headline || null,
      category: d.category,
      property_type: d.propertyType,
      location_label: d.locationLabel,
      neighborhood: d.neighborhood || null,
      city: d.city || "Nairobi",
      price: d.priceOnRequest ? null : (d.price ?? null),
      currency: d.currency,
      price_on_request: d.priceOnRequest,
      bedrooms: d.bedrooms ?? null,
      bathrooms: d.bathrooms ?? null,
      area_sqm: d.areaSqm ?? null,
      plot_size_label: d.plotSizeLabel || null,
      description: d.description,
      status: d.status,
      is_featured: d.isFeatured,
      ...(d.status === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", input.listingId)
    .select("id, slug")
    .single();

  if (error || !updated) {
    return { error: error?.message ?? "Could not update listing." };
  }

  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/listings");
  revalidatePath(`/listings/${updated.slug}`);
  revalidatePath("/tours");
  return { ok: true, id: updated.id, slug: updated.slug };
}

export async function deleteListingAction(listingId: string) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  if (!z.string().uuid().safeParse(listingId).success) {
    return { error: "Invalid listing identifier." };
  }

  // Gather uploaded Storage files before cascade delete
  const { data: mediaRows } = await auth.supabase
    .from("listing_media")
    .select("storage_path")
    .eq("listing_id", listingId);

  const { error } = await auth.supabase
    .from("listings")
    .delete()
    .eq("id", listingId);

  if (error) return { error: error.message };

  const paths = (mediaRows ?? [])
    .map((m) => m.storage_path)
    .filter((p): p is string => Boolean(p));

  if (paths.length > 0) {
    await auth.supabase.storage.from("listing-media").remove(paths);
  }

  revalidatePath("/admin/listings");
  revalidatePath("/listings");
  revalidatePath("/tours");
  return { ok: true };
}

export async function updateListingStatusAction(input: {
  listingId: string;
  status: "draft" | "published" | "archived";
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const { data: updated, error } = await auth.supabase
    .from("listings")
    .update({
      status: input.status,
      ...(input.status === "published"
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", input.listingId)
    .select("slug")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/listings");
  if (updated?.slug) revalidatePath(`/listings/${updated.slug}`);
  revalidatePath("/tours");
  return { ok: true };
}

export async function registerListingMediaAction(input: {
  listingId: string;
  storagePath: string;
  altText: string;
  width: number;
  height: number;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const { data: existing } = await auth.supabase
    .from("listing_media")
    .select("id, sort_order, is_cover")
    .eq("listing_id", input.listingId)
    .order("sort_order", { ascending: false });

  const hasCover = (existing ?? []).some((m) => m.is_cover);
  const nextSort =
    existing && existing.length > 0 ? existing[0].sort_order + 1 : 0;

  const { data, error } = await auth.supabase
    .from("listing_media")
    .insert({
      listing_id: input.listingId,
      storage_path: input.storagePath,
      alt_text: input.altText.slice(0, 180),
      width: input.width,
      height: input.height,
      sort_order: nextSort,
      is_cover: !hasCover,
    })
    .select()
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to record uploaded photo." };
  }

  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/listings");
  revalidatePath("/tours");
  return { ok: true, media: data };
}

export async function reorderListingMediaAction(input: {
  listingId: string;
  orderedIds: string[];
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const updates = input.orderedIds.map((id, index) =>
    auth.supabase
      .from("listing_media")
      .update({ sort_order: index })
      .eq("id", id)
      .eq("listing_id", input.listingId)
  );

  const results = await Promise.all(updates);
  const firstError = results.find((r) => r.error)?.error;
  if (firstError) return { error: firstError.message };

  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/listings");
  revalidatePath("/tours");
  return { ok: true };
}

export async function setCoverMediaAction(input: {
  listingId: string;
  mediaId: string;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const { error: clearErr } = await auth.supabase
    .from("listing_media")
    .update({ is_cover: false })
    .eq("listing_id", input.listingId)
    .eq("is_cover", true);

  if (clearErr) return { error: clearErr.message };

  const { error: setErr } = await auth.supabase
    .from("listing_media")
    .update({ is_cover: true })
    .eq("id", input.mediaId)
    .eq("listing_id", input.listingId);

  if (setErr) return { error: setErr.message };

  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/admin/listings");
  revalidatePath("/listings");
  revalidatePath("/tours");
  return { ok: true };
}

export async function updateListingMediaMetaAction(input: {
  listingId: string;
  mediaId: string;
  altText?: string;
  linkedSocialPostId?: string | null;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const patch: { alt_text?: string; linked_social_post_id?: string | null } = {};
  if (typeof input.altText === "string") patch.alt_text = input.altText.trim();
  if (input.linkedSocialPostId !== undefined) {
    patch.linked_social_post_id = input.linkedSocialPostId;
  }

  const { error } = await auth.supabase
    .from("listing_media")
    .update(patch)
    .eq("id", input.mediaId)
    .eq("listing_id", input.listingId);

  if (error) return { error: error.message };

  if (input.linkedSocialPostId) {
    await auth.supabase.from("listing_social_links").upsert(
      {
        listing_id: input.listingId,
        social_post_id: input.linkedSocialPostId,
      },
      { onConflict: "listing_id,social_post_id" }
    );
  }

  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/listings");
  revalidatePath("/tours");
  return { ok: true };
}

export async function deleteListingMediaAction(input: {
  listingId: string;
  mediaId: string;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const { data: media } = await auth.supabase
    .from("listing_media")
    .select("storage_path, is_cover")
    .eq("id", input.mediaId)
    .eq("listing_id", input.listingId)
    .single();

  const { error } = await auth.supabase
    .from("listing_media")
    .delete()
    .eq("id", input.mediaId)
    .eq("listing_id", input.listingId);

  if (error) return { error: error.message };

  if (media?.storage_path) {
    await auth.supabase.storage.from("listing-media").remove([media.storage_path]);
  }

  if (media?.is_cover) {
    const { data: nextPhoto } = await auth.supabase
      .from("listing_media")
      .select("id")
      .eq("listing_id", input.listingId)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextPhoto) {
      await auth.supabase
        .from("listing_media")
        .update({ is_cover: true })
        .eq("id", nextPhoto.id);
    }
  }

  revalidatePath(`/admin/listings/${input.listingId}`);
  revalidatePath("/listings");
  revalidatePath("/tours");
  return { ok: true };
}