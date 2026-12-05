"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { STUDIO_DISABLED_PREFIXES } from "@/lib/constants";
import { DesktopNavbar } from "./DesktopNavbar";
import { MobileNavbar } from "./MobileNavbar";

export interface NavbarProps {
  tiktokUrl?: string;
  tiktokHandle?: string;
}

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  window.addEventListener("resize", callback, { passive: true });
  return () => {
    window.removeEventListener("scroll", callback);
    window.removeEventListener("resize", callback);
  };
}

function getPassedLogoTrigger() {
  const el = document.getElementById("logotrigger");
  if (!el) return true;
  return el.getBoundingClientRect().top <= window.innerHeight * 0.5;
}

function getPassedColorTrigger() {
  const el = document.getElementById("colortrigger");
  if (!el) return true;
  return el.getBoundingClientRect().top <= window.innerHeight * 0.5;
}

function getServerFalse() {
  return false;
}

/**
 * Coordinates the scroll-triggered BrandLogo reveal (`#logotrigger`) and
 * on-media -> semantic surface ink transition (`#colortrigger`) on `/`,
 * while keeping navigation immediately visible across inner storefront pages.
 */
export function Navbar({
  tiktokUrl = "https://www.tiktok.com/@_purityhomes?lang=en",
  tiktokHandle = "@_purityhomes",
}: NavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const passedLogo = useSyncExternalStore(
    subscribeScroll,
    getPassedLogoTrigger,
    getServerFalse
  );
  const passedColor = useSyncExternalStore(
    subscribeScroll,
    getPassedColorTrigger,
    getServerFalse
  );

  const isStudioRoute = STUDIO_DISABLED_PREFIXES.some(
  (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isStudioRoute) return null;

  const showLogo = !isHome || passedLogo;
  const onMedia = isHome && !passedColor;

  return (
    <>
      <DesktopNavbar
        showLogo={showLogo}
        onMedia={onMedia}
        animateEntrance={isHome}
        tiktokUrl={tiktokUrl}
        tiktokHandle={tiktokHandle}
      />
      <MobileNavbar
        showLogo={showLogo}
        onMedia={onMedia}
        animateEntrance={isHome}
        tiktokUrl={tiktokUrl}
        tiktokHandle={tiktokHandle}
      />
    </>
  );
}