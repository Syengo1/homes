"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { NAV_LINKS } from "@/lib/constants";
import { EASINGS, HERO_TIMING } from "@/lib/motion";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BrandLogo } from "./BrandLogo";
import { RollingLabel } from "./RollingLabel";

interface MobileNavbarProps {
  showLogo: boolean;
  onMedia: boolean;
  animateEntrance: boolean;
  tiktokUrl: string;
  tiktokHandle: string;
}

const MOBILE_ITEMS = [
  ...NAV_LINKS,
  { label: "Inquire", href: "/#inquire" },
] as const;

export function MobileNavbar({
  showLogo,
  onMedia,
  animateEntrance,
  tiktokUrl,
  tiktokHandle,
}: MobileNavbarProps) {
  const [open, setOpen] = useState(false);

  const inkClass = open
    ? "text-foreground"
    : onMedia
      ? "text-media-foreground"
      : "text-foreground";
  const buttonClass =
    onMedia && !open
      ? "bg-nav-glass-media border border-media-foreground/20 text-media-foreground"
      : "bg-nav-glass border border-border text-foreground";

  useEffect(() => {
    const root = document.documentElement;
    const mainEl = document.querySelector("main[data-ph-main]");

    if (open) {
      root.classList.add("ph-menu-open");
      mainEl?.setAttribute("inert", "");
    } else {
      root.classList.remove("ph-menu-open");
      mainEl?.removeAttribute("inert");
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      root.classList.remove("ph-menu-open");
      mainEl?.removeAttribute("inert");
    };
  }, [open]);

  return (
    <header
      data-ph-navbar=""
      className="fixed top-0 left-0 z-40 flex h-[64px] w-full flex-col min-[810px]:hidden"
    >
      {/* Top-left Mobile Brand Lockup */}
      <motion.div
        initial={false}
        animate={{ opacity: showLogo || open ? 1 : 0 }}
        transition={{ duration: 0.45, ease: EASINGS.smoothInOut }}
        className="absolute top-4 left-4 z-20"
        style={{ pointerEvents: showLogo || open ? "auto" : "none" }}
      >
        <Link
          href="/"
          aria-label="Purity Homes — Home"
          onClick={() => setOpen(false)}
          className={`block no-underline transition-colors duration-500 ${inkClass}`}
        >
          <BrandLogo compact />
        </Link>
      </motion.div>

      {/* Top-right Theme Toggle + Menu <-> Close Pill */}
      <motion.div
        initial={animateEntrance ? { opacity: 0.001, y: 10 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          type: "tween",
          delay: animateEntrance ? HERO_TIMING.mobile.navPillDelay : 0,
          duration: animateEntrance ? 0.9 : 0.25,
          ease: EASINGS.softDecel,
        }}
        className="absolute top-3.5 right-4 z-20 flex items-center gap-2"
      >
        <div className="rounded-sm bg-background/85 backdrop-blur-md">
          <ThemeToggle />
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="ph-mobile-overlay"
          onClick={() => setOpen((prev) => !prev)}
          className={`flex h-9 items-center justify-center rounded-sm px-3.5 backdrop-blur-md transition-colors duration-500 ${buttonClass}`}
        >
          <RollingLabel
            text="Menu"
            rolledText="Close"
            rolled={open}
            className="font-sans text-[12px] font-medium tracking-[0.16em] uppercase"
            style={{ lineHeight: "1em" }}
          />
        </button>
      </motion.div>

      {/* Fullscreen Monochrome Menu Overlay */}
      <motion.div
        id="ph-mobile-overlay"
        aria-hidden={!open}
        initial={false}
        animate={{ opacity: open ? 1 : 0 }}
        transition={{ duration: 0.55, ease: EASINGS.editorialOut }}
        className="fixed inset-0 z-10 flex flex-col justify-center bg-background px-6 text-foreground"
        style={{
          pointerEvents: open ? "auto" : "none",
          visibility: open ? "visible" : "hidden",
        }}
      >
        <nav aria-label="Main" className="flex flex-col items-start gap-5">
          {MOBILE_ITEMS.map((item, index) => (
            <Link
              key={item.label}
              href={item.href}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="inline-flex text-foreground no-underline"
            >
              <RollingLabel
                text={item.label}
                show={open}
                rollInDelay={index * 0.08}
                className="font-display text-4xl font-normal tracking-tight"
                style={{ lineHeight: "1.15em" }}
              />
            </Link>
          ))}

          <a
            href={tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={open ? 0 : -1}
            className="mt-6 inline-flex items-center gap-1.5 border-t border-border pt-6 text-xs tracking-[0.2em] text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            Follow {tiktokHandle}
            <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
          </a>
        </nav>
      </motion.div>
    </header>
  );
}