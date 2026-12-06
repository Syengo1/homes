"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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

interface NetworkInformationLike extends EventTarget {
  saveData?: boolean;
  effectiveType?: string;
}

function getNetworkConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
}

function subscribeConnection(callback: () => void) {
  const conn = getNetworkConnection();
  conn?.addEventListener("change", callback);
  return () => conn?.removeEventListener("change", callback);
}

function getShouldStreamVideoSnapshot(): boolean {
  const conn = getNetworkConnection();
  if (!conn) return true;
  if (conn.saveData) return false;
  if (conn.effectiveType === "slow-2g" || conn.effectiveType === "2g") {
    return false;
  }
  return true;
}

function getServerFalse(): boolean {
  return false;
}

export interface VideoGrowProps {
  webmUrl?: string | null;
  mp4Url?: string | null;
  posterUrl: string;
  fallbackPosterUrl?: string;
  description: string;
  isMobile: boolean;
  startScale?: number;
  startRadius?: number;
  startOpacity?: number;
  loop?: boolean;
}

export function VideoGrow({
  webmUrl,
  mp4Url,
  posterUrl,
  fallbackPosterUrl,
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
  const hasRevealedRef = useRef(false);
  const isVisibleRef = useRef(true);

  const reducedMotion = useReducedMotion();
  const isTabVisible = useTabVisible();
  const isTabVisibleRef = useRef(isTabVisible);
  const networkAllowsVideo = useSyncExternalStore(
    subscribeConnection,
    getShouldStreamVideoSnapshot,
    getServerFalse
  );

  const hasVideoSource = Boolean(webmUrl || mp4Url);
  const shouldRenderVideo =
    hasVideoSource && networkAllowsVideo && !reducedMotion;
  const sourceKey = [webmUrl ?? "", mp4Url ?? ""].join("|");

  // Derived states avoid synchronous setState inside effects
  const [readySourceKey, setReadySourceKey] = useState<string | null>(null);
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);

  const isVideoReady = shouldRenderVideo && readySourceKey === sourceKey;
  const activePosterUrl =
    failedPosterUrl === posterUrl && fallbackPosterUrl
      ? fallbackPosterUrl
      : posterUrl;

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

  // Pause ambient video when browser tab hides; resume when visible & in viewport
  useEffect(() => {
    isTabVisibleRef.current = isTabVisible;
    const video = videoRef.current;
    if (!video || !shouldRenderVideo) return;

    if (isTabVisible && isVisibleRef.current && canPlayRef.current) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isTabVisible, shouldRenderVideo]);

  // Auto-pause ambient video when scrolled out of viewport
  useEffect(() => {
    const el = containerRef.current;
    const video = videoRef.current;
    if (!el || !video || !shouldRenderVideo) return;

    const io = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
      if (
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
  }, [shouldRenderVideo, sourceKey]);

  // Run one-time circular clip-path reveal & early playback schedule
  useEffect(() => {
    if (reducedMotion) {
      hasRevealedRef.current = true;
      canPlayRef.current = false;
      progress.set(1);
      opacity.set(1);
      videoRef.current?.pause();
      return;
    }

    // If reveal already finished and user resized across 810px, keep canvas open
    if (hasRevealedRef.current) {
      progress.set(1);
      opacity.set(1);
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
      onComplete: () => {
        hasRevealedRef.current = true;
      },
    });

    const fadeControls = animate(opacity, 1, {
      type: "tween",
      duration: timing.videoFadeDuration,
      delay: timing.videoRevealDelay,
      ease: EASINGS.videoFade,
    });

    const playStartMs =
      Math.max(0, timing.videoRevealDelay - timing.videoPlayEarly) * 1000;

    const playTimer = window.setTimeout(() => {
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

    return () => {
      clipControls.stop();
      fadeControls.stop();
      window.clearTimeout(playTimer);
    };
  }, [
    reducedMotion,
    progress,
    opacity,
    clampedStartOpacity,
    timing.videoRevealDelay,
    timing.videoRevealDuration,
    timing.videoFadeDuration,
    timing.videoPlayEarly,
  ]);

  // Seamless playback resume when swapping desktop <-> mobile <video> after intro
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldRenderVideo) return;

    if (canPlayRef.current && isVisibleRef.current && isTabVisibleRef.current) {
      video.play().catch(() => {});
    }
  }, [shouldRenderVideo, sourceKey]);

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
        {/* Frame-0 Poster Layer (stays visible until first video frame actually plays) */}
        <motion.div
          style={{ scale: reducedMotion || isVideoReady ? 1 : imageScale }}
          className="absolute inset-0"
        >
          <Image
            src={activePosterUrl}
            alt=""
            aria-hidden="true"
            fill
            loading="eager"
            onError={() => setFailedPosterUrl(posterUrl)}
            sizes="100vw"
            className="object-cover"
          />
        </motion.div>

        {/* Dual-Codec Ambient Video Layer (crossfades cleanly once decoding starts) */}
        {shouldRenderVideo && (
          <video
            ref={videoRef}
            key={sourceKey}
            aria-hidden="true"
            muted
            loop={loop}
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            onPlaying={() => setReadySourceKey(sourceKey)}
            className={`absolute -top-0.5 -left-0.5 block h-[calc(100%+4px)] w-[calc(100%+4px)] max-w-none object-cover transition-opacity duration-500 ${
              isVideoReady ? "opacity-100" : "opacity-0"
            }`}
          >
            {webmUrl && <source src={webmUrl} type="video/webm" />}
            {mp4Url && <source src={mp4Url} type="video/mp4" />}
          </video>
        )}

        {/* Semantic monochrome vignette for crisp wordmark contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-media-stage/55 via-media-stage/25 to-media-stage/75"
        />
      </motion.div>
    </div>
  );
}