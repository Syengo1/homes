// src/features/inquiries/actions.ts
"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const inquirySchema = z.object({
  listingId: z.string().uuid().optional().nullable(),
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  phone: z.string().trim().max(40).optional(),
  intent: z.enum(["buy", "sell", "invest", "viewing", "general"]).default("viewing"),
  preferredDate: z.string().optional(),
  message: z.string().trim().max(2000).optional(),
});

export async function submitInquiryAction(
  payload: z.infer<typeof inquirySchema>
) {
  const parsed = inquirySchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your inquiry details." };
  }

  const supabase = await createClient();
  const d = parsed.data;

  const { error } = await supabase.from("inquiries").insert({
    listing_id: d.listingId ?? null,
    full_name: d.fullName,
    email: d.email,
    phone: d.phone || null,
    intent: d.intent,
    preferred_date: d.preferredDate || null,
    message: d.message || "",
  });

  if (error) {
    return { error: "Could not submit your inquiry right now. Please try again." };
  }

  return { ok: true };
}