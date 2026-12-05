// src/app/(admin)/admin/layout.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Building2, Film, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth/security";
import { signOutAction } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: {
    default: "Realtor Studio",
    template: "%s | Purity Homes Studio",
  },
  robots: { index: false, follow: false },
};

const NAV_ITEMS = [
  { href: "/admin/listings", label: "Listings & Media", icon: Building2 },
  { href: "/admin/social-hub", label: "Social Hub", icon: Film },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAdmin();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-8">
            <Link href="/admin/listings" className="flex flex-col">
              <span className="font-display text-lg tracking-wide text-foreground">
                PURITY HOMES
              </span>
              <span className="text-[9px] tracking-[0.26em] text-muted-foreground uppercase">
                Studio Console
              </span>
            </Link>

            <nav aria-label="Studio navigation" className="hidden items-center gap-1 sm:flex">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="inline-flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Icon className="size-3.5" strokeWidth={1.25} />
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/tours"
              target="_blank"
              className="hidden items-center gap-1 text-xs tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:text-foreground md:inline-flex"
            >
              Live Cinema
              <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
            </Link>

            <span className="hidden text-xs text-muted-foreground lg:inline">
              {profile.email}
            </span>

            <form action={signOutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="rounded-sm text-[11px] tracking-[0.14em] uppercase"
              >
                <LogOut className="mr-1.5 size-3.5" strokeWidth={1.25} />
                Sign Out
              </Button>
            </form>
          </div>
        </div>

        {/* Mobile Secondary Nav */}
        <nav
          aria-label="Mobile studio navigation"
          className="flex border-t border-border px-4 sm:hidden"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-1 items-center justify-center gap-2 py-2.5 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
            >
              <Icon className="size-3.5" strokeWidth={1.25} />
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        {children}
      </main>
    </div>
  );
}