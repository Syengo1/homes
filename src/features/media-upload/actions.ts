// src/features/media-upload/actions.ts
"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { verifyAdminAction } from "@/lib/auth/security";

// Module-private schemas: "use server" files may only export async functions (and erased TS types)
const uuidSchema = z.string().uuid("Invalid identifier.");

const listingStatusSchema = z.enum(["draft", "published", "archived"]);

const listingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(140, "Title cannot exceed 140 characters."),
  headline: z.string().trim().max(200).optional().nullable(),
  category: z.enum(["buy", "invest", "sold"]).default("buy"),
  propertyType: z.string().trim().min(2, "Property type is required.").max(60),
  locationLabel: z.string().trim().min(2, "Location is required.").max(120),
  neighborhood: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().min(1).max(80).default("Nairobi"),
  price: z
    .number()
    .finite()
    .nonnegative("Price cannot be negative.")
    .max(999_999_999_999, "Price exceeds maximum supported amount.")
    .nullable()
    .optional(),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3,6}$/, "Currency must be a valid code (e.g. KES or USD).")
    .transform((v) => v.toUpperCase())
    .default("KES"),
  priceOnRequest: z.boolean().default(false),
  bedrooms: z.number().int().min(0).max(50).nullable().optional(),
  bathrooms: z.number().finite().min(0).max(50).nullable().optional(),
  areaSqm: z.number().finite().min(0).max(1_000_000).nullable().optional(),
  plotSizeLabel: z.string().trim().max(80).optional().nullable(),
  description: z.string().max(5000).default(""),
  status: listingStatusSchema.default("draft"),
  isFeatured: z.boolean().default(false),
});

const safeStoragePathSchema = z
  .string()
  .trim()
  .min(3, "Storage path is required.")
  .max(512, "Storage path is too long.")
  .refine(
    (p) =>
      !p.startsWith("/") &&
      !p.includes("..") &&
      !/^https?:\/\//i.test(p) &&
      /^[a-zA-Z0-9/_.-]+$/.test(p),
    "Invalid storage object path."
  );

const registerMediaSchema = z.object({
  listingId: uuidSchema,
  storagePath: safeStoragePathSchema,
  altText: z.string().trim().max(180).default(""),
  width: z.number().int().positive().max(20_000),
  height: z.number().int().positive().max(20_000),
});

const reorderMediaSchema = z.object({
  listingId: uuidSchema,
  orderedIds: z
    .array(uuidSchema)
    .min(1, "At least one photo ID is required.")
    .max(200)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Duplicate photo IDs in reorder payload."
    ),
});

const coverMediaSchema = z.object({
  listingId: uuidSchema,
  mediaId: uuidSchema,
});

const updateMediaMetaSchema = z.object({
  listingId: uuidSchema,
  mediaId: uuidSchema,
  altText: z.string().trim().max(180).optional(),
  linkedSocialPostId: uuidSchema.nullable().optional(),
});

const updateStatusSchema = z.object({
  listingId: uuidSchema,
  status: listingStatusSchema,
});

export type ListingFormPayload = z.input<typeof listingFormSchema>;

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const suffix = randomBytes(3).toString("hex");
  return `${base || "residence"}-${suffix}`;
}

function isBucketStoragePath(path: string | null | undefined): path is string {
  if (!path) return false;
  const trimmed = path.trim();
  return (
    trimmed.length > 0 &&
    !trimmed.startsWith("/") &&
    !trimmed.includes("..") &&
    !/^https?:\/\//i.test(trimmed)
  );
}

function roundDecimal(value: number | null | undefined, places: number): number | null {
  if (value === null || value === undefined) return null;
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function revalidateListingRoutes(listingId?: string, slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/listings");
  revalidatePath("/tours");
  revalidatePath("/admin/listings");
  revalidatePath("/admin/social-hub");
  if (listingId) {
    revalidatePath(`/admin/listings/${listingId}`);
  }
  if (slug) {
    revalidatePath(`/listings/${slug}`);
  }
}

export async function createListingAction(payload: ListingFormPayload) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = listingFormSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid listing details." };
  }

  const d = parsed.data;
  const baseRow = {
    title: d.title,
    headline: d.headline || null,
    category: d.category,
    property_type: d.propertyType,
    location_label: d.locationLabel,
    neighborhood: d.neighborhood || null,
    city: d.city || "Nairobi",
    price: d.priceOnRequest ? null : roundDecimal(d.price, 2),
    currency: d.currency,
    price_on_request: d.priceOnRequest,
    bedrooms: d.bedrooms ?? null,
    bathrooms: roundDecimal(d.bathrooms, 1),
    area_sqm: roundDecimal(d.areaSqm, 2),
    plot_size_label: d.plotSizeLabel || null,
    description: d.description,
    status: d.status,
    is_featured: d.isFeatured,
    ...(d.status === "published"
      ? { published_at: new Date().toISOString() }
      : {}),
  };

  let created: { id: string; slug: string } | null = null;
  let lastError: string | null = null;

  // Retry once on the rare event of a slug collision (Postgres 23505)
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await auth.supabase
      .from("listings")
      .insert({ ...baseRow, slug: slugify(d.title) })
      .select("id, slug")
      .single();

    if (!error && data) {
      created = data;
      break;
    }

    lastError = error?.message ?? "Could not create listing.";
    if (error?.code !== "23505") break;
  }

  if (!created) {
    return { error: lastError ?? "Could not create listing." };
  }

  revalidateListingRoutes(created.id, created.slug);
  return { ok: true, id: created.id };
}

export async function updateListingAction(input: {
  listingId: string;
  data: ListingFormPayload;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const idCheck = uuidSchema.safeParse(input.listingId);
  if (!idCheck.success) return { error: "Invalid listing identifier." };

  const parsed = listingFormSchema.safeParse(input.data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid listing details." };
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("listings")
    .select("id, published_at")
    .eq("id", idCheck.data)
    .maybeSingle();

  if (fetchErr) return { error: fetchErr.message };
  if (!existing) return { error: "Residence not found." };

  const d = parsed.data;
  const shouldSetPublishedAt =
    d.status === "published" && !existing.published_at;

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
      price: d.priceOnRequest ? null : roundDecimal(d.price, 2),
      currency: d.currency,
      price_on_request: d.priceOnRequest,
      bedrooms: d.bedrooms ?? null,
      bathrooms: roundDecimal(d.bathrooms, 1),
      area_sqm: roundDecimal(d.areaSqm, 2),
      plot_size_label: d.plotSizeLabel || null,
      description: d.description,
      status: d.status,
      is_featured: d.isFeatured,
      ...(shouldSetPublishedAt
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", idCheck.data)
    .select("id, slug")
    .single();

  if (error || !updated) {
    return { error: error?.message ?? "Could not update listing." };
  }

  revalidateListingRoutes(updated.id, updated.slug);
  return { ok: true, id: updated.id, slug: updated.slug };
}

export async function deleteListingAction(listingId: string) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const idCheck = uuidSchema.safeParse(listingId);
  if (!idCheck.success) return { error: "Invalid listing identifier." };

  const [listingRes, mediaRes] = await Promise.all([
    auth.supabase
      .from("listings")
      .select("slug")
      .eq("id", idCheck.data)
      .maybeSingle(),
    auth.supabase
      .from("listing_media")
      .select("storage_path")
      .eq("listing_id", idCheck.data),
  ]);

  const { error } = await auth.supabase
    .from("listings")
    .delete()
    .eq("id", idCheck.data);

  if (error) return { error: error.message };

  const bucketPaths = (mediaRes.data ?? [])
    .map((m) => m.storage_path)
    .filter(isBucketStoragePath);

  if (bucketPaths.length > 0) {
    const { error: storageErr } = await auth.supabase.storage
      .from("listing-media")
      .remove(bucketPaths);
    if (storageErr) {
      console.error(
        "[deleteListingAction] Failed to clean up Storage files:",
        storageErr.message
      );
    }
  }

  revalidateListingRoutes(idCheck.data, listingRes.data?.slug);
  return { ok: true };
}

export async function updateListingStatusAction(input: {
  listingId: string;
  status: "draft" | "published" | "archived";
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = updateStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid status update." };
  }

  const { listingId, status } = parsed.data;

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("listings")
    .select("id, published_at")
    .eq("id", listingId)
    .maybeSingle();

  if (fetchErr) return { error: fetchErr.message };
  if (!existing) return { error: "Residence not found." };

  const shouldSetPublishedAt =
    status === "published" && !existing.published_at;

  const { data: updated, error } = await auth.supabase
    .from("listings")
    .update({
      status,
      ...(shouldSetPublishedAt
        ? { published_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", listingId)
    .select("slug")
    .single();

  if (error) return { error: error.message };

  revalidateListingRoutes(listingId, updated?.slug);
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

  const parsed = registerMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid media metadata." };
  }

  const { listingId, storagePath, altText, width, height } = parsed.data;

  const [listingRes, existingRes] = await Promise.all([
    auth.supabase
      .from("listings")
      .select("slug")
      .eq("id", listingId)
      .maybeSingle(),
    auth.supabase
      .from("listing_media")
      .select("id, sort_order, is_cover")
      .eq("listing_id", listingId)
      .order("sort_order", { ascending: false }),
  ]);

  if (!listingRes.data) {
    return { error: "Target residence not found." };
  }

  const existing = existingRes.data ?? [];
  const hasCover = existing.some((m) => m.is_cover);
  const nextSort = existing.length > 0 ? existing[0].sort_order + 1 : 0;

  const insertPayload = {
    listing_id: listingId,
    storage_path: storagePath,
    alt_text: altText,
    width,
    height,
    sort_order: nextSort,
    is_cover: !hasCover,
  };

  let { data, error } = await auth.supabase
    .from("listing_media")
    .insert(insertPayload)
    .select()
    .single();

  // Handle concurrent multi-file upload race on uq_listing_single_cover
  if (error?.code === "23505" && insertPayload.is_cover) {
    const retry = await auth.supabase
      .from("listing_media")
      .insert({
        ...insertPayload,
        is_cover: false,
        sort_order: nextSort + 1,
      })
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { error: error?.message ?? "Failed to record uploaded photo." };
  }

  revalidateListingRoutes(listingId, listingRes.data.slug);
  return { ok: true, media: data };
}

export async function reorderListingMediaAction(input: {
  listingId: string;
  orderedIds: string[];
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = reorderMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid photo order." };
  }

  const { listingId, orderedIds } = parsed.data;

  const [listingRes, ...results] = await Promise.all([
    auth.supabase
      .from("listings")
      .select("slug")
      .eq("id", listingId)
      .maybeSingle(),
    ...orderedIds.map((id, index) =>
      auth.supabase
        .from("listing_media")
        .update({ sort_order: index })
        .eq("id", id)
        .eq("listing_id", listingId)
    ),
  ]);

  const firstError = results.find((r) => r.error)?.error;
  if (firstError) return { error: firstError.message };

  revalidateListingRoutes(listingId, listingRes.data?.slug);
  return { ok: true };
}

export async function setCoverMediaAction(input: {
  listingId: string;
  mediaId: string;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = coverMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid cover selection." };
  }

  const { listingId, mediaId } = parsed.data;

  // Verify target belongs to this listing and capture previous cover before mutating
  const [listingRes, targetRes, prevCoverRes] = await Promise.all([
    auth.supabase
      .from("listings")
      .select("slug")
      .eq("id", listingId)
      .maybeSingle(),
    auth.supabase
      .from("listing_media")
      .select("id, is_cover")
      .eq("id", mediaId)
      .eq("listing_id", listingId)
      .maybeSingle(),
    auth.supabase
      .from("listing_media")
      .select("id")
      .eq("listing_id", listingId)
      .eq("is_cover", true)
      .maybeSingle(),
  ]);

  if (!targetRes.data) {
    return { error: "Photo not found for this residence." };
  }
  if (targetRes.data.is_cover) {
    return { ok: true };
  }

  const previousCoverId = prevCoverRes.data?.id ?? null;

  if (previousCoverId) {
    const { error: clearErr } = await auth.supabase
      .from("listing_media")
      .update({ is_cover: false })
      .eq("id", previousCoverId)
      .eq("listing_id", listingId);

    if (clearErr) return { error: clearErr.message };
  }

  const { error: setErr } = await auth.supabase
    .from("listing_media")
    .update({ is_cover: true })
    .eq("id", mediaId)
    .eq("listing_id", listingId);

  if (setErr) {
    // Best-effort rollback so the listing never ends up coverless
    if (previousCoverId) {
      await auth.supabase
        .from("listing_media")
        .update({ is_cover: true })
        .eq("id", previousCoverId)
        .eq("listing_id", listingId);
    }
    return { error: setErr.message };
  }

  revalidateListingRoutes(listingId, listingRes.data?.slug);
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

  const parsed = updateMediaMetaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid media update." };
  }

  const { listingId, mediaId, altText, linkedSocialPostId } = parsed.data;

  const patch: { alt_text?: string; linked_social_post_id?: string | null } = {};
  if (altText !== undefined) patch.alt_text = altText;
  if (linkedSocialPostId !== undefined) {
    patch.linked_social_post_id = linkedSocialPostId;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: true };
  }

  const [listingRes, updateRes] = await Promise.all([
    auth.supabase
      .from("listings")
      .select("slug")
      .eq("id", listingId)
      .maybeSingle(),
    auth.supabase
      .from("listing_media")
      .update(patch)
      .eq("id", mediaId)
      .eq("listing_id", listingId),
  ]);

  if (updateRes.error) return { error: updateRes.error.message };

  if (linkedSocialPostId) {
    const { error: linkErr } = await auth.supabase
      .from("listing_social_links")
      .upsert(
        {
          listing_id: listingId,
          social_post_id: linkedSocialPostId,
        },
        { onConflict: "listing_id,social_post_id" }
      );

    if (linkErr) {
      return { error: `Photo tagged, but failed to link tour: ${linkErr.message}` };
    }
  }

  revalidateListingRoutes(listingId, listingRes.data?.slug);
  return { ok: true };
}

export async function deleteListingMediaAction(input: {
  listingId: string;
  mediaId: string;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = coverMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid photo identifier." };
  }

  const { listingId, mediaId } = parsed.data;

  const [listingRes, mediaRes] = await Promise.all([
    auth.supabase
      .from("listings")
      .select("slug")
      .eq("id", listingId)
      .maybeSingle(),
    auth.supabase
      .from("listing_media")
      .select("storage_path, is_cover")
      .eq("id", mediaId)
      .eq("listing_id", listingId)
      .maybeSingle(),
  ]);

  const media = mediaRes.data;
  if (!media) {
    return { ok: true };
  }

  const { error } = await auth.supabase
    .from("listing_media")
    .delete()
    .eq("id", mediaId)
    .eq("listing_id", listingId);

  if (error) return { error: error.message };

  if (isBucketStoragePath(media.storage_path)) {
    const { error: storageErr } = await auth.supabase.storage
      .from("listing-media")
      .remove([media.storage_path]);
    if (storageErr) {
      console.error(
        "[deleteListingMediaAction] Failed to remove Storage file:",
        storageErr.message
      );
    }
  }

  if (media.is_cover) {
    const { data: nextPhoto } = await auth.supabase
      .from("listing_media")
      .select("id")
      .eq("listing_id", listingId)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextPhoto) {
      await auth.supabase
        .from("listing_media")
        .update({ is_cover: true })
        .eq("id", nextPhoto.id)
        .eq("listing_id", listingId);
    }
  }

  revalidateListingRoutes(listingId, listingRes.data?.slug);
  return { ok: true };
}