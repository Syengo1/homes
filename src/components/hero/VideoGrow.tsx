"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { EASINGS, HERO_TIMING } from "@/lib/motion";
import { useTabVisible } from "@/hooks/use-tab-visibility";

export interface VideoGrowProps {
  videoUrl?: string | null;
  posterUrl: string;
  description: string;
  isMobile: boolean;
  startScale?: number;
  startRadius?: number;
  startOpacity?: number;
  loop?: boolean;
}

export function VideoGrow({
  videoUrl,
  posterUrl,
  description,
  isMobile,
  startScale = 0,
  startRadius = 2000,
  startOpacity = 0,
  loop = true,
}: VideoGrowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dimsRef = useRef({ w: 0, h: 0 });
  const canPlayRef = useRef(false);
  const isVisibleRef = useRef(true);

  const reducedMotion = useReducedMotion();
  const isTabVisible = useTabVisible();
  const isTabVisibleRef = useRef(isTabVisible);

  const timing = isMobile ? HERO_TIMING.mobile : HERO_TIMING.desktop;
  const clampedStartOpacity = Math.max(0, Math.min(1, startOpacity / 100));

  const progress = useMotionValue(0);
  const opacity = useMotionValue(clampedStartOpacity);
  const imageScale = useTransform(progress, [0, 1], [1.08, 1]);

  const maxInset = Math.max(0, Math.min(50, (100 - startScale) / 2));

  const clipPath = useTransform(progress, (p) => {
    if (p >= 1) return "inset(0% round 0px)";
    const insetPct = maxInset * (1 - p);
    let radius = startRadius * (1 - p);
    const { w, h } = dimsRef.current;
    if (w > 0 && h > 0) {
      radius = Math.min(
        radius,
        (Math.min(w, h) * (1 - (2 * insetPct) / 100)) / 2
      );
    }
    return `inset(${insetPct.toFixed(3)}% round ${Math.max(0, radius).toFixed(2)}px)`;
  });

  // Track container dimensions for accurate circular clamping
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateDims = () => {
      const rect = el.getBoundingClientRect();
      dimsRef.current = { w: rect.width, h: rect.height };
    };

    updateDims();
    const ro = new ResizeObserver(updateDims);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause ambient video whenever the browser tab is hidden; resume when visible & in view
  useEffect(() => {
    isTabVisibleRef.current = isTabVisible;
    const video = videoRef.current;
    if (!video || !videoUrl) return;

    if (
      !reducedMotion &&
      isTabVisible &&
      isVisibleRef.current &&
      canPlayRef.current
    ) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isTabVisible, reducedMotion, videoUrl]);

  // Auto-pause ambient video when scrolled out of viewport
  useEffect(() => {
    const el = containerRef.current;
    const video = videoRef.current;
    if (!el || !video || !videoUrl) return;

    const io = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
      if (
        !reducedMotion &&
        entry.isIntersecting &&
        canPlayRef.current &&
        isTabVisibleRef.current
      ) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });

    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion, videoUrl]);

  // Run synchronized clip-path expansion, opacity fade, and optional early video start
  useEffect(() => {
    if (reducedMotion) {
      progress.set(1);
      opacity.set(1);
      canPlayRef.current = false;
      videoRef.current?.pause();
      return;
    }

    progress.set(0);
    opacity.set(clampedStartOpacity);
    canPlayRef.current = false;

    const video = videoRef.current;
    if (video) {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }

    const clipControls = animate(progress, 1, {
      type: "tween",
      duration: timing.videoRevealDuration,
      delay: timing.videoRevealDelay,
      ease: EASINGS.heroDramatic,
    });

    const fadeControls = animate(opacity, 1, {
      type: "tween",
      duration: timing.videoFadeDuration,
      delay: timing.videoRevealDelay,
      ease: EASINGS.videoFade,
    });

    let playTimer: number | undefined;
    if (videoUrl) {
      const playStartMs =
        Math.max(0, timing.videoRevealDelay - timing.videoPlayEarly) * 1000;

      playTimer = window.setTimeout(() => {
        canPlayRef.current = true;
        const vid = videoRef.current;
        if (!vid) return;
        try {
          vid.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads
        }
        if (isVisibleRef.current && isTabVisibleRef.current) {
          vid.play().catch(() => {});
        }
      }, playStartMs);
    }

    return () => {
      clipControls.stop();
      fadeControls.stop();
      if (playTimer !== undefined) window.clearTimeout(playTimer);
    };
  }, [
    isMobile,
    reducedMotion,
    progress,
    opacity,
    clampedStartOpacity,
    timing.videoRevealDelay,
    timing.videoRevealDuration,
    timing.videoFadeDuration,
    timing.videoPlayEarly,
    videoUrl,
  ]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={description}
      className="relative h-full w-full overflow-hidden"
    >
      <motion.div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          clipPath,
          WebkitClipPath: clipPath,
          opacity,
          transform: "translateZ(0)",
          isolation: "isolate",
        }}
      >
        <motion.div
          style={{ scale: reducedMotion ? 1 : imageScale }}
          className="absolute inset-0"
        >
          <Image
            src={posterUrl}
            alt=""
            aria-hidden="true"
            fill
            loading="eager"
            sizes="100vw"
            className="object-cover"
          />
        </motion.div>

        {videoUrl && (
          <video
            ref={videoRef}
            key={videoUrl}
            src={videoUrl}
            aria-hidden="true"
            muted
            loop={loop}
            playsInline
            preload="auto"
            className="absolute -top-0.5 -left-0.5 block h-[calc(100%+4px)] w-[calc(100%+4px)] max-w-none object-cover"
          />
        )}

        {/* Semantic monochrome vignette for crisp wordmark contrast over any residence photo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-media-stage/55 via-media-stage/25 to-media-stage/75"
        />
      </motion.div>
    </div>
  );
}