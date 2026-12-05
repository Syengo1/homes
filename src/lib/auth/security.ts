import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

interface RateEntry {
  count: number;
  resetAt: number;
}

// Per-instance limiter; back with Redis (e.g., Upstash) for multi-region deployments
const attemptStore = new Map<string, RateEntry>();

function pruneExpired(now: number) {
  if (attemptStore.size < 250) return;
  for (const [key, entry] of attemptStore.entries()) {
    if (entry.resetAt <= now) attemptStore.delete(key);
  }
}

export function checkRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpired(now);

  const entry = attemptStore.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attemptStore.get(key);

  if (!entry || entry.resetAt <= now) {
    attemptStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
    attemptStore.set(key, entry);
  }
}

export function clearRateLimit(key: string): void {
  attemptStore.delete(key);
}

export async function getClientFingerprint(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  const realIp = headerStore.get("x-real-ip");
  const ip = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return ip;
}

/**
 * Prevents open-redirect attacks via ?next=//evil.com or javascript: URIs.
 * Only permits relative internal /admin routes.
 */
export function sanitizeAdminRedirect(rawNext: string | null | undefined): string {
  if (!rawNext || typeof rawNext !== "string") return "/admin/listings";
  const trimmed = rawNext.trim();

  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n]/.test(trimmed)
  ) {
    return "/admin/listings";
  }

  return trimmed.startsWith("/admin") ? trimmed : "/admin/listings";
}

/**
 * Server-side defense-in-depth guard for layouts, pages, and Server Actions.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/login?error=unauthorized");
  }

  return { supabase, user, profile };
}

/**
 * Non-redirecting admin verifier for Server Actions returning structured errors.
 */
export async function verifyAdminAction() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false as const, error: "Session expired. Please sign in again." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { ok: false as const, error: "Administrator privileges required." };
  }

  return { ok: true as const, supabase, user };
}