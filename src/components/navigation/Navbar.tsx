"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { STUDIO_DISABLED_PREFIXES } from "@/lib/constants";
import { HERO_TIMING } from "@/lib/motion";
import { useTabVisible } from "@/hooks/use-tab-visibility";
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

export function Navbar({
  tiktokUrl = "https://www.tiktok.com/@_purityhomes?lang=en",
  tiktokHandle = "@_purityhomes",
}: NavbarProps) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const isTabVisible = useTabVisible();

  const isStudioRoute = STUDIO_DISABLED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isHome = pathname === "/";

  const [hasNavEntered, setHasNavEntered] = useState(false);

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

  useEffect(() => {
    if (!isHome || reducedMotion || hasNavEntered || !isTabVisible) return;

    const finishMs = (HERO_TIMING.desktop.navCtaDelay + 0.95) * 1000;
    const timer = window.setTimeout(() => {
      setHasNavEntered(true);
    }, finishMs);

    return () => window.clearTimeout(timer);
  }, [hasNavEntered, isHome, isTabVisible, reducedMotion]);

  if (isStudioRoute) return null;

  const showLogo = !isHome || passedLogo;
  const onMedia = isHome && !passedColor;
  const navReady =
    !isHome || Boolean(reducedMotion) || hasNavEntered || isTabVisible;
  const delayEntrance = isHome && !reducedMotion && !hasNavEntered;

  return (
    <>
      <DesktopNavbar
        showLogo={showLogo}
        onMedia={onMedia}
        navReady={navReady}
        delayEntrance={delayEntrance}
        tiktokUrl={tiktokUrl}
        tiktokHandle={tiktokHandle}
      />
      <MobileNavbar
        showLogo={showLogo}
        onMedia={onMedia}
        navReady={navReady}
        delayEntrance={delayEntrance}
        tiktokUrl={tiktokUrl}
        tiktokHandle={tiktokHandle}
      />
    </>
  );
}