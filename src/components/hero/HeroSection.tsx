"use client";

import { useRef, useSyncExternalStore } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { BREAKPOINTS, HERO_MEDIA } from "@/lib/constants";
import { VideoGrow } from "./VideoGrow";
import { HeroWordmarkStage } from "./HeroWordmarkStage";

export interface HeroSectionProps {
  posterUrl?: string;
  desktopVideoUrl?: string | null;
  mobileVideoUrl?: string | null;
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
  desktopVideoUrl = HERO_MEDIA.desktopVideoUrl,
  mobileVideoUrl = HERO_MEDIA.mobileVideoUrl,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerFalse
  );

  // Scroll-linked hero exit: scales 1 -> 1.03 and softly dims as user scrolls past the Hero
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.03]);
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.25]);
  const textParallaxY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);

  const activeVideo = isMobile ? mobileVideoUrl : desktopVideoUrl;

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
      {/* Background Circular-Reveal Architectural Canvas */}
      <div className="absolute inset-0 h-full w-full">
        <VideoGrow
          videoUrl={activeVideo}
          posterUrl={posterUrl}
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
    </motion.section>
  );
}