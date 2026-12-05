"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  clearRateLimit,
  getClientFingerprint,
  recordFailedAttempt,
  sanitizeAdminRedirect,
} from "@/lib/auth/security";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  next: z.string().optional(),
  website: z.string().max(0).optional(), // Hidden honeypot field
});

const resetSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
});

export interface AuthActionState {
  status: "idle" | "error" | "success";
  message?: string;
  retryAfterSeconds?: number;
}

const GENERIC_AUTH_ERROR =
  "Unable to verify your credentials. Check your email and password and try again.";

export async function signInAdminAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const startedAt = Date.now();
  const ip = await getClientFingerprint();

  // Honeypot trap for automated bots
  const honeypot = String(formData.get("website") ?? "");
  if (honeypot.length > 0) {
    return { status: "error", message: GENERIC_AUTH_ERROR };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ? String(formData.get("next")) : undefined,
    website: honeypot,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? GENERIC_AUTH_ERROR,
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const ipKey = `login:ip:${ip}`;
  const acctKey = `login:acct:${ip}:${normalizedEmail}`;

  const ipLimit = checkRateLimit(ipKey);
  const acctLimit = checkRateLimit(acctKey);

  if (!ipLimit.allowed || !acctLimit.allowed) {
    const retryAfterSeconds = Math.max(
      ipLimit.retryAfterSeconds,
      acctLimit.retryAfterSeconds
    );
    return {
      status: "error",
      message: `Too many sign-in attempts. Please wait ${Math.ceil(retryAfterSeconds / 60)} minute(s) before trying again.`,
      retryAfterSeconds,
    };
  }

  const supabase = await createClient();
  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: parsed.data.password,
    });

  // Normalize minimum latency (350ms) to reduce timing side-channels
  const elapsed = Date.now() - startedAt;
  if (elapsed < 350) {
    await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
  }

  if (authError || !authData.user) {
    if (process.env.NODE_ENV === "development") {
      console.error("[signInAdminAction] Auth failed:", {
        status: authError?.status,
        code: authError?.code,
        message: authError?.message,
      });
    }
    recordFailedAttempt(ipKey);
    recordFailedAttempt(acctKey);
    return { status: "error", message: GENERIC_AUTH_ERROR };
  }

  // Strictly enforce administrator role; immediately revoke non-admin sessions
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    if (process.env.NODE_ENV === "development") {
      console.error("[signInAdminAction] Admin profile check failed:", {
        userId: authData.user.id,
        profile,
        profileError: profileError?.message,
        profileErrorCode: profileError?.code,
      });
    }
    await supabase.auth.signOut();
    recordFailedAttempt(ipKey);
    recordFailedAttempt(acctKey);
    return { status: "error", message: GENERIC_AUTH_ERROR };
  }

  clearRateLimit(ipKey);
  clearRateLimit(acctKey);

  const safeTarget = sanitizeAdminRedirect(parsed.data.next);
  redirect(safeTarget === "/admin" ? "/admin/listings" : safeTarget);
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const ip = await getClientFingerprint();
  const ipKey = `reset:ip:${ip}`;
  const limit = checkRateLimit(ipKey);

  if (!limit.allowed) {
    return {
      status: "error",
      message: "Too many reset requests. Please wait a few minutes and try again.",
    };
  }

  const parsed = resetSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  recordFailedAttempt(ipKey);

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  // Generic success response prevents email enumeration
  await supabase.auth.resetPasswordForEmail(parsed.data.email.toLowerCase(), {
    redirectTo: `${siteUrl}/login?reset=sent`,
  });

  return {
    status: "success",
    message:
      "If an administrator account matches that email, a secure recovery link has been dispatched.",
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}