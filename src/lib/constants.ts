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

export const HERO_MEDIA = {
  /**
   * Optional ambient hero video clips (e.g. "/hero/purity-desktop.mp4").
   * When null, VideoGrow reveals the flagship architectural cover photograph cleanly.
   */
  desktopVideoUrl: null as string | null,
  mobileVideoUrl: null as string | null,
  fallbackPosterUrl:
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=85",
  description:
    "Purity Homes luxury architectural residence framed in minimalist monochrome light",
} as const;

/** Routes where editorial smooth-scroll & custom cursor step aside for native precision */
export const STUDIO_DISABLED_PREFIXES = ["/admin", "/login"] as const;