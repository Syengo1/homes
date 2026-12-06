"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  BREAKPOINTS,
  HERO_MEDIA,
  type HeroMediaVariant,
} from "@/lib/constants";
import { HERO_TIMING } from "@/lib/motion";
import { useTabVisible } from "@/hooks/use-tab-visibility";
import { VideoGrow } from "./VideoGrow";
import { HeroWordmarkStage } from "./HeroWordmarkStage";

export interface HeroSectionProps {
  /** Fallback architectural poster if the frame-0 WebP poster is unavailable */
  posterUrl?: string;
  desktopMedia?: HeroMediaVariant;
  mobileMedia?: HeroMediaVariant;
  /** If true, replays the hero reveal every time the user leaves and returns to the tab */
  replayOnRevisit?: boolean;
}

function subscribeMobile(callback: () => void) {
  const mq = window.matchMedia(BREAKPOINTS.mobileQuery);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getMobileSnapshot() {
  return window.matchMedia(BREAKPOINTS.mobileQuery).matches;
}

function getServerFalse() {
  return false;
}

export function HeroSection({
  posterUrl = HERO_MEDIA.fallbackPosterUrl,
  desktopMedia = HERO_MEDIA.desktop,
  mobileMedia = HERO_MEDIA.mobile,
  replayOnRevisit = false,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();
  const isTabVisible = useTabVisible();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerFalse
  );

  const [isInView, setIsInView] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);

  // Track whether the hero is actually on screen (prevents wasting intro on /#advisory deep-links)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  const timing = isMobile ? HERO_TIMING.mobile : HERO_TIMING.desktop;
  const introDurationMs = Math.ceil(
    Math.max(
      (timing.videoRevealDelay + timing.videoFadeDuration) * 1000,
      timing.stage2AtMs +
        timing.stage3DeltaMs +
        (timing.ctaDelayAfterStage3 + 0.85) * 1000
    )
  );

  // Play only when tab is active + hero is visible (or stay mounted once completed)
  const shouldPlayIntro = Boolean(
    reducedMotion ||
      (replayOnRevisit
        ? isTabVisible && isInView
        : hasCompleted || (isTabVisible && isInView))
  );

  // Lock completed state only if the user remained on the visible tab through the full reveal
  useEffect(() => {
    if (reducedMotion || replayOnRevisit || hasCompleted) return;
    if (!isTabVisible || !isInView) return;

    const timer = window.setTimeout(() => {
      setHasCompleted(true);
    }, introDurationMs);

    return () => window.clearTimeout(timer);
  }, [
    hasCompleted,
    introDurationMs,
    isInView,
    isTabVisible,
    reducedMotion,
    replayOnRevisit,
  ]);

  // Scroll-linked hero exit: scales 1 -> 1.03 and softly dims as user scrolls past the Hero
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.03]);
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.25]);
  const textParallaxY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);

  const activeMedia = isMobile ? mobileMedia : desktopMedia;
  const resolvedPoster = activeMedia.posterUrl ?? posterUrl;

  return (
    <motion.section
      id="top"
      ref={sectionRef}
      aria-label="Purity Homes Hero"
      className="relative z-[2] h-dvh w-full overflow-hidden bg-media-stage"
      style={{
        scale: heroScale,
        opacity: heroOpacity,
        willChange: "transform, opacity",
      }}
    >
      {/* Preload exact frame-0 poster silently while waiting in a background tab */}
      {!shouldPlayIntro && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0"
        >
          <Image
            src={resolvedPoster}
            alt=""
            fill
            loading="eager"
            sizes="100vw"
            className="object-cover"
          />
        </div>
      )}

      {shouldPlayIntro && (
        <>
          {/* Background Circular-Reveal Architectural Canvas */}
          <div className="absolute inset-0 h-full w-full">
            <VideoGrow
              webmUrl={activeMedia.webmUrl}
              mp4Url={activeMedia.mp4Url}
              posterUrl={resolvedPoster}
              fallbackPosterUrl={posterUrl}
              description={HERO_MEDIA.description}
              isMobile={isMobile}
              startScale={0}
              startRadius={2000}
              startOpacity={0}
              loop
            />
          </div>

          {/* Foreground 3-Stage Preloader -> PURITY / HOMES Corner-Dock Choreography */}
          <motion.div
            className="ph-hero-overlay absolute inset-0 z-[5] h-full w-full"
            style={{ y: textParallaxY, willChange: "transform" }}
          >
            <HeroWordmarkStage isMobile={isMobile} />
          </motion.div>
        </>
      )}
    </motion.section>
  );
}