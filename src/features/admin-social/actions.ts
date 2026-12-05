"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { verifyAdminAction } from "@/lib/auth/security";

const uuidSchema = z.string().uuid();

export async function linkSocialPostToListingAction(input: {
  socialPostId: string;
  listingId: string;
  isPrimaryTour?: boolean;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const parsed = z
    .object({
      socialPostId: uuidSchema,
      listingId: uuidSchema,
      isPrimaryTour: z.boolean().optional().default(false),
    })
    .safeParse(input);

  if (!parsed.success) return { error: "Invalid listing or video ID." };

  const { error } = await auth.supabase.from("listing_social_links").upsert(
    {
      social_post_id: parsed.data.socialPostId,
      listing_id: parsed.data.listingId,
      is_primary_tour: parsed.data.isPrimaryTour,
    },
    { onConflict: "listing_id,social_post_id" }
  );

  if (error) return { error: error.message };

  revalidatePath("/admin/social-hub");
  revalidatePath("/tours");
  return { ok: true };
}

export async function unlinkSocialPostFromListingAction(input: {
  socialPostId: string;
  listingId: string;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase
    .from("listing_social_links")
    .delete()
    .eq("social_post_id", input.socialPostId)
    .eq("listing_id", input.listingId);

  if (error) return { error: error.message };

  revalidatePath("/admin/social-hub");
  revalidatePath("/tours");
  return { ok: true };
}

export async function toggleSocialPostFlagsAction(input: {
  socialPostId: string;
  isPublished?: boolean;
  isFeatured?: boolean;
}) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const updates: { is_published?: boolean; is_featured?: boolean } = {};
  if (typeof input.isPublished === "boolean") updates.is_published = input.isPublished;
  if (typeof input.isFeatured === "boolean") updates.is_featured = input.isFeatured;

  const { error } = await auth.supabase
    .from("social_posts")
    .update(updates)
    .eq("id", input.socialPostId);

  if (error) return { error: error.message };

  revalidatePath("/admin/social-hub");
  revalidatePath("/tours");
  return { ok: true };
}

export async function deleteSocialPostAction(socialPostId: string) {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  if (!uuidSchema.safeParse(socialPostId).success) {
    return { error: "Invalid post identifier." };
  }

  const { data: post } = await auth.supabase
    .from("social_posts")
    .select("cached_thumbnail_path, fallback_video_path")
    .eq("id", socialPostId)
    .single();

  const { error } = await auth.supabase
    .from("social_posts")
    .delete()
    .eq("id", socialPostId);

  if (error) return { error: error.message };

  // Clean up cached Storage artifacts
  const pathsToRemove = [
    post?.cached_thumbnail_path,
    post?.fallback_video_path,
  ].filter((p): p is string => Boolean(p));

  if (pathsToRemove.length > 0) {
    await auth.supabase.storage.from("social-media").remove(pathsToRemove);
  }

  revalidatePath("/admin/social-hub");
  revalidatePath("/tours");
  return { ok: true };
}