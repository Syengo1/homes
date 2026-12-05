// src/app/(marketing)/layout.tsx
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/navigation/Navbar";
import { BrandLogo } from "@/components/navigation/BrandLogo";

interface SocialLinkEntry {
  platform?: string;
  handle?: string;
  url?: string;
}

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("contact_email, social_links")
    .maybeSingle();

  const links = Array.isArray(data?.social_links)
    ? (data.social_links as SocialLinkEntry[])
    : [];
  const tiktok = links.find((l) => l.platform === "tiktok");
  const tiktokUrl =
    tiktok?.url ?? "https://www.tiktok.com/@_purityhomes?lang=en";
  const tiktokHandle = tiktok?.handle ?? "@_purityhomes";

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <Navbar tiktokUrl={tiktokUrl} tiktokHandle={tiktokHandle} />
      <main
        id="main"
        data-ph-main=""
        className="flex-1 pt-[68px] min-[810px]:pt-[96px]"
      >
        {children}
      </main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-5 py-10 text-center sm:flex-row sm:px-8 sm:text-left lg:px-12">
          <Link href="/" className="text-foreground no-underline">
            <BrandLogo />
          </Link>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Purity Homes. Curated Luxury Real Estate.
          </p>
        </div>
      </footer>
    </div>
  );
}