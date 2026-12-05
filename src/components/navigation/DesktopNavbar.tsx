"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { NAV_LINKS } from "@/lib/constants";
import { EASINGS, HERO_TIMING } from "@/lib/motion";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BrandLogo } from "./BrandLogo";
import { RollingLabel } from "./RollingLabel";
import { ActionButton } from "./ActionButton";

export interface DesktopNavbarProps {
  showLogo: boolean;
  onMedia: boolean;
  navReady: boolean;
  delayEntrance: boolean;
  tiktokUrl: string;
  tiktokHandle: string;
}

function DesktopNavLink({
  href,
  label,
  isActive,
}: {
  href: string;
  label: string;
  isActive: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={`flex items-center justify-center px-3 py-2 text-current no-underline transition-opacity ${
        isActive ? "opacity-100" : "opacity-80 hover:opacity-100"
      }`}
    >
      <RollingLabel
        text={label}
        rolled={hovered}
        className={`font-sans text-[12px] font-medium tracking-[0.14em] uppercase ${
          isActive ? "underline decoration-current/50 underline-offset-4" : ""
        }`}
        style={{ lineHeight: "1.2em" }}
      />
    </Link>
  );
}

export function DesktopNavbar({
  showLogo,
  onMedia,
  navReady,
  delayEntrance,
  tiktokUrl,
  tiktokHandle,
}: DesktopNavbarProps) {
  const pathname = usePathname();
  const inkClass = onMedia ? "text-media-foreground" : "text-foreground";
  const pillClass = onMedia
    ? "bg-nav-glass-media border border-media-foreground/15 text-media-foreground"
    : "bg-nav-glass border border-border text-foreground";

  return (
    <header
      data-ph-navbar=""
      className="fixed top-0 left-0 z-40 hidden h-[96px] w-full flex-row items-center justify-between min-[810px]:flex"
    >
      {/* Left: Scroll-triggered Brand Logo on /, always visible on inner routes */}
      <motion.div
        initial={false}
        animate={{ opacity: showLogo ? 1 : 0 }}
        transition={{ duration: 0.45, ease: EASINGS.smoothInOut }}
        aria-hidden={!showLogo}
        className="flex h-full flex-1 items-center justify-start"
        style={{
          paddingLeft: "max(48px, calc(var(--ph-page-w, 100vw) * 0.03))",
          pointerEvents: showLogo ? "auto" : "none",
        }}
      >
        <Link
          href="/"
          tabIndex={showLogo ? 0 : -1}
          aria-label="Purity Homes — Home"
          className={`inline-flex items-center no-underline transition-colors duration-500 ${inkClass}`}
        >
          <BrandLogo surface={onMedia ? "glass-media" : "glass"} />
        </Link>
      </motion.div>

      {/* Right: Frosted Link Pill + TikTok Handle + Theme Toggle + Inquire CTA */}
      <nav
        aria-label="Main"
        className="flex h-full flex-1 flex-row items-center justify-end gap-2"
        style={{
          paddingRight: "max(48px, calc(var(--ph-page-w, 100vw) * 0.03))",
        }}
      >
        <motion.div
          initial={delayEntrance ? { opacity: 0.001, y: 10 } : false}
          animate={navReady ? { opacity: 1, y: 0 } : { opacity: 0.001, y: 10 }}
          transition={
            navReady
              ? {
                  type: "tween",
                  delay: delayEntrance ? HERO_TIMING.desktop.navPillDelay : 0,
                  duration: delayEntrance ? 0.9 : 0.25,
                  ease: EASINGS.softDecel,
                }
              : { duration: 0 }
          }
          style={{ pointerEvents: navReady ? "auto" : "none" }}
          className={`flex flex-row items-center justify-center rounded-sm px-1.5 backdrop-blur-md transition-colors duration-500 ${pillClass}`}
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              !item.href.includes("#") &&
              (pathname === item.href ||
                pathname.startsWith(`${item.href}/`));
            return (
              <DesktopNavLink
                key={item.label}
                href={item.href}
                label={item.label}
                isActive={isActive}
              />
            );
          })}

          <a
            href={tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border-l border-current/15 px-3 py-2 font-sans text-[12px] tracking-[0.12em] text-current uppercase opacity-80 transition-opacity hover:opacity-100"
          >
            {tiktokHandle}
            <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
          </a>
        </motion.div>

        <motion.div
          initial={delayEntrance ? { opacity: 0.001, y: 10 } : false}
          animate={navReady ? { opacity: 1, y: 0 } : { opacity: 0.001, y: 10 }}
          transition={
            navReady
              ? {
                  type: "tween",
                  delay: delayEntrance ? HERO_TIMING.desktop.navCtaDelay : 0,
                  duration: delayEntrance ? 0.9 : 0.25,
                  ease: EASINGS.softDecel,
                }
              : { duration: 0 }
          }
          style={{ pointerEvents: navReady ? "auto" : "none" }}
          className="flex items-center gap-2"
        >
          <div className="rounded-sm bg-background/85 backdrop-blur-md">
            <ThemeToggle />
          </div>
          <ActionButton
            text="Inquire"
            href="/#inquire"
            variant={onMedia ? "on-media" : "primary"}
          />
        </motion.div>
      </nav>
    </header>
  );
}