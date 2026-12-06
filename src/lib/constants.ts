export const BREAKPOINTS = {
  mobileMax: 809.98,
  mobileQuery: "(max-width: 809.98px)",
  desktopQuery: "(min-width: 810px)",
} as const;

export const NAV_LINKS = [
  { label: "Residences", href: "/listings" },
  { label: "Video Tours", href: "/tours" },
  { label: "Advisory", href: "/#advisory" },
] as const;

export interface HeroMediaVariant {
  webmUrl: string | null;
  mp4Url: string | null;
  posterUrl: string | null;
}

const supabaseBaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(
  /\/+$/,
  ""
);
const HERO_ASSET_BASE = supabaseBaseUrl
  ? `${supabaseBaseUrl}/storage/v1/object/public/social-media/hero`
  : "/hero";

export const HERO_MEDIA = {
  desktop: {
    webmUrl: `${HERO_ASSET_BASE}/hero-desktop.webm`,
    mp4Url: `${HERO_ASSET_BASE}/hero-desktop.mp4`,
    posterUrl: `${HERO_ASSET_BASE}/hero-desktop-poster.webp`,
  } satisfies HeroMediaVariant,
  mobile: {
    webmUrl: `${HERO_ASSET_BASE}/hero-mobile.webm`,
    mp4Url: `${HERO_ASSET_BASE}/hero-mobile.mp4`,
    posterUrl: `${HERO_ASSET_BASE}/hero-mobile-poster.webp`,
  } satisfies HeroMediaVariant,
  fallbackPosterUrl:
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=85",
  description:
    "Purity Homes luxury architectural residence framed in minimalist monochrome light",
} as const;

/** Routes where editorial smooth-scroll & custom cursor step aside for native precision */
export const STUDIO_DISABLED_PREFIXES = ["/admin", "/login"] as const;