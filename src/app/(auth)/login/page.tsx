import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeAdminRedirect } from "@/lib/auth/security";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Studio Sign In",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeAdminRedirect(params.next);

  // If already signed in as admin, forward directly to the studio
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role === "admin") {
      redirect(nextPath);
    }
  }

  let initialNotice: string | null = null;
  if (params.error === "unauthorized") {
    initialNotice = "Please sign in with an authorized administrator account.";
  } else if (params.reset === "sent") {
    initialNotice = "Follow the link sent to your inbox to update your password.";
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12">
      <LoginForm nextPath={nextPath} initialNotice={initialNotice} />
    </main>
  );
}