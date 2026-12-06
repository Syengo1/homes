"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { buildTikTokPlayerUrl } from "@/lib/media/tiktok";
import { cn } from "@/lib/utils";
import { getReelCoverCandidates, getReelCoverMeta } from "../cover";
import type { ShowroomReel } from "../types";

type PlayerMode =
  | "native-video"
  | "facade"
  | "queued"
  | "loading"
  | "ready"
  | "fallback-link";

interface TikTokEmbedMessage {
  "x-tiktok-player"?: boolean;
  type?: string;
  value?: unknown;
}

interface TikTokFacadePlayerProps {
  reel: ShowroomReel;
  autoActivate?: boolean;
  /** Short settle delay (ms) before mounting third-party iframes on scroll/swipe */
  autoActivateDelayMs?: number;
  isMuted: boolean;
  isDragging?: boolean;
  isFullscreen?: boolean;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  /** Fires when the user explicitly initiates playback so the showroom unlocks autoplay */
  onUserActivate?: () => void;
}

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

function buildEmbedUrl(reel: ShowroomReel, isMuted: boolean): string {
  if (reel.platform === "youtube") {
    const params = new URLSearchParams({
      autoplay: "1",
      mute: isMuted ? "1" : "0",
      loop: "1",
      playlist: reel.externalId,
      playsinline: "1",
      rel: "0",
      modestbranding: "1",
    });
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(reel.externalId)}?${params.toString()}`;
  }

  if (reel.platform === "instagram") {
    return `https://www.instagram.com/p/${encodeURIComponent(reel.externalId)}/embed/`;
  }

  return buildTikTokPlayerUrl(reel.externalId, {
    autoplay: true,
    loop: true,
    controls: true,
    description: false,
    musicInfo: false,
  });
}

function getPlatformLabel(platform: ShowroomReel["platform"]): string {
  if (platform === "instagram") return "Instagram";
  if (platform === "youtube") return "YouTube";
  return "TikTok";
}

function ArchitecturalBackdropCrest() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-media-stage"
    >
      {/* Subtle architectural luminance & hairline grid */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 34%, color-mix(in oklab, var(--media-foreground) 16%, transparent) 0%, transparent 64%), linear-gradient(180deg, color-mix(in oklab, var(--media-foreground) 6%, transparent) 0%, transparent 45%, color-mix(in oklab, var(--media-stage) 95%, black) 100%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--media-foreground) 1px, transparent 1px), linear-gradient(to bottom, var(--media-foreground) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />

      {/* Centered Purity Homes roofline watermark */}
      <div className="absolute inset-x-0 top-[24%] flex flex-col items-center justify-center text-media-foreground/20">
        <svg
          width="68"
          height="56"
          viewBox="0 0 36 30"
          fill="none"
          className="shrink-0"
        >
          <path
            d="M2 15.5L18 3L34 15.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="square"
          />
          <path
            d="M6.5 16L18 7L29.5 16"
            stroke="currentColor"
            strokeWidth="0.8"
            strokeLinecap="square"
            opacity="0.7"
          />
          <rect x="14.5" y="13.5" width="2.6" height="2.6" fill="currentColor" />
          <rect x="18.9" y="13.5" width="2.6" height="2.6" fill="currentColor" />
          <rect x="14.5" y="17.9" width="2.6" height="2.6" fill="currentColor" />
          <rect x="18.9" y="17.9" width="2.6" height="2.6" fill="currentColor" />
          <path
            d="M6 25.5H30"
            stroke="currentColor"
            strokeWidth="0.9"
            opacity="0.6"
          />
        </svg>
        <span className="mt-2 font-display text-[10px] tracking-[0.38em] uppercase">
          Purity Homes
        </span>
      </div>
    </div>
  );
}

export function TikTokFacadePlayer({
  reel,
  autoActivate = false,
  autoActivateDelayMs = 350,
  isMuted,
  isDragging = false,
  isFullscreen = false,
  onToggleMute,
  onToggleFullscreen,
  onUserActivate,
}: TikTokFacadePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerApiReadyRef = useRef(false);
  const tapStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const pulseTimerRef = useRef<number | null>(null);

  const hasNativeVideo = Boolean(reel.fallbackVideoUrl);
  const coverCandidates = useMemo(() => getReelCoverCandidates(reel), [reel]);
  const coverMeta = useMemo(() => getReelCoverMeta(reel), [reel]);

  const [coverIndex, setCoverIndex] = useState(0);
  const [mode, setMode] = useState<PlayerMode>(() => {
    if (hasNativeVideo) return "native-video";
    if (autoActivate) {
      return autoActivateDelayMs > 0 ? "queued" : "loading";
    }
    return "facade";
  });
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [playerApiReady, setPlayerApiReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(hasNativeVideo);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [tapPulse, setTapPulse] = useState<"play" | "pause" | null>(null);

  const activeCoverUrl = coverCandidates[coverIndex] ?? null;
  const isTikTok = reel.platform === "tiktok";
  const platformLabel = getPlatformLabel(reel.platform);
  const embedUrl = buildEmbedUrl(reel, isMuted);

  const flashTapPulse = useCallback((kind: "play" | "pause") => {
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    setTapPulse(kind);
    pulseTimerRef.current = window.setTimeout(() => {
      pulseTimerRef.current = null;
      setTapPulse(null);
    }, 520);
  }, []);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  // Wait briefly during scroll/swipe spring settle before mounting third-party iframe
  useEffect(() => {
    if (mode !== "queued") return;

    const timer = window.setTimeout(() => {
      setMode("loading");
    }, autoActivateDelayMs);

    return () => window.clearTimeout(timer);
  }, [autoActivateDelayMs, mode]);

  const postToTikTok = useCallback(
    (type: string, value?: number) => {
      if (!isTikTok || !playerApiReadyRef.current) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(
        {
          "x-tiktok-player": true,
          type,
          ...(value !== undefined ? { value } : {}),
        },
        "https://www.tiktok.com"
      );
    },
    [isTikTok]
  );

  // Sync mute state on native video element
  useEffect(() => {
    if (mode === "native-video" && videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, mode]);

  // Listen for TikTok Embed Player v1 postMessage events
  useEffect(() => {
    if (!isTikTok || (mode !== "loading" && mode !== "ready")) return;

    const handleMessage = (event: MessageEvent<unknown>) => {
      if (
        event.origin !== "https://www.tiktok.com" &&
        event.origin !== "https://tiktok.com"
      ) {
        return;
      }

      if (
        iframeRef.current?.contentWindow &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }

      let payload: TikTokEmbedMessage | null = null;
      if (typeof event.data === "string") {
        try {
          payload = JSON.parse(event.data) as TikTokEmbedMessage;
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === "object") {
        payload = event.data as TikTokEmbedMessage;
      }

      if (!payload || !payload["x-tiktok-player"]) return;

      if (payload.type === "onPlayerReady") {
        playerApiReadyRef.current = true;
        setPlayerApiReady(true);
        setIframeLoaded(true);
        setIsRateLimited(false);
        setMode("ready");

        const win = iframeRef.current?.contentWindow;
        win?.postMessage(
          { "x-tiktok-player": true, type: isMuted ? "mute" : "unMute" },
          "https://www.tiktok.com"
        );
        win?.postMessage(
          { "x-tiktok-player": true, type: "play" },
          "https://www.tiktok.com"
        );
      } else if (
        payload.type === "onStateChange" &&
        typeof payload.value === "number"
      ) {
        setIsPlaying(payload.value === 1);
        if (payload.value === 1 || payload.value === 2) {
          setIframeLoaded(true);
          setMode("ready");
        }
      } else if (payload.type === "onError" || payload.type === "onPlayerError") {
        const val = payload.value as
          | { errorCode?: number; errorType?: string }
          | number
          | undefined;
        const rateLimited =
          val === 2009 ||
          (typeof val === "object" &&
            val !== null &&
            (val.errorCode === 2009 || val.errorType === "rate_limited"));

        setIsRateLimited(rateLimited);
        setMode(reel.fallbackVideoUrl ? "native-video" : "fallback-link");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isMuted, isTikTok, mode, reel.fallbackVideoUrl]);

  // Sync mute state into TikTok iframe once API is ready
  useEffect(() => {
    if (playerApiReady && mode === "ready") {
      postToTikTok(isMuted ? "mute" : "unMute");
    }
  }, [isMuted, mode, playerApiReady, postToTikTok]);

  const handleIframeLoad = () => {
    setIframeLoaded(true);
    setMode((prev) => (prev === "loading" ? "ready" : prev));
  };

  const handleFacadePlay = () => {
    if (isDragging) return;
    onUserActivate?.();
    setMode("loading");
  };

  const handleTogglePlay = useCallback(
    (showPulse = false) => {
      if (mode === "native-video" && videoRef.current) {
        onUserActivate?.();
        if (videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
          setIsPlaying(true);
          if (showPulse) flashTapPulse("play");
        } else {
          videoRef.current.pause();
          setIsPlaying(false);
          if (showPulse) flashTapPulse("pause");
        }
        return;
      }

      if (mode === "facade" || mode === "queued") {
        onUserActivate?.();
        setMode("loading");
        return;
      }

      if (playerApiReady) {
        const nextPlaying = !isPlaying;
        postToTikTok(nextPlaying ? "play" : "pause");
        setIsPlaying(nextPlaying);
        if (showPulse) flashTapPulse(nextPlaying ? "play" : "pause");
      }
    },
    [
      flashTapPulse,
      isPlaying,
      mode,
      onUserActivate,
      playerApiReady,
      postToTikTok,
    ]
  );

  const handleShieldPointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    tapStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };
  };

  const handleShieldPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = tapStartRef.current;
    tapStartRef.current = null;
    if (!start || isDragging) return;

    const dx = Math.abs(event.clientX - start.x);
    const dy = Math.abs(event.clientY - start.y);
    const elapsed = performance.now() - start.time;

    if (dx < 8 && dy < 8 && elapsed < 320) {
      handleTogglePlay(true);
    }
  };

  const handleRetry = () => {
    onUserActivate?.();
    playerApiReadyRef.current = false;
    setPlayerApiReady(false);
    setIframeLoaded(false);
    setIsRateLimited(false);
    setRetryCount((c) => c + 1);
    setMode("loading");
  };

  const isIframeVisible = mode === "ready" || iframeLoaded;
  const isLoadingVisual =
    mode === "queued" || (mode === "loading" && !iframeLoaded);
  const hasActiveGestureShield =
    mode === "native-video" || (mode === "ready" && isTikTok && playerApiReady);
  const needsEdgeSwipeRails =
    (mode === "loading" || mode === "ready") && !hasActiveGestureShield;

  return (
    <div
      data-cursor="native"
      className={cn(
        "relative h-full w-full overflow-hidden bg-media-stage select-none",
        isFullscreen
          ? "rounded-none border-0 shadow-none"
          : "rounded-lg border border-border shadow-2xl"
      )}
    >
      {/* Resolved Visual Cover Frame (Cascades: Poster -> Tagged Photo -> Residence Cover -> Crest Backdrop) */}
      {activeCoverUrl ? (
        <Image
          src={activeCoverUrl}
          alt={coverMeta.headline}
          fill
          loading="eager"
          onError={() => setCoverIndex((idx) => idx + 1)}
          sizes={isFullscreen ? "100vw" : "(max-width: 768px) 100vw, 430px"}
          className="pointer-events-none object-cover transition-transform duration-700 ease-out"
        />
      ) : (
        <ArchitecturalBackdropCrest />
      )}

      {/* Tier 1: Direct Native MP4/WebM Clip */}
      {mode === "native-video" && reel.fallbackVideoUrl && (
        <motion.video
          ref={videoRef}
          src={reel.fallbackVideoUrl}
          poster={activeCoverUrl ?? undefined}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: SMOOTH_EASE }}
          className={cn(
            "pointer-events-none absolute inset-0 z-10 h-full w-full",
            isFullscreen
              ? "object-cover sm:object-contain landscape:object-contain"
              : "object-cover"
          )}
        />
      )}

      {/* Tier 2: Embedded Social Video Player */}
      {(mode === "loading" || mode === "ready") && (
        <motion.iframe
          key={`${reel.id}-${retryCount}`}
          ref={iframeRef}
          src={embedUrl}
          title={coverMeta.headline}
          onLoad={handleIframeLoad}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          initial={{ opacity: 0 }}
          animate={{ opacity: isIframeVisible ? 1 : 0 }}
          transition={{ duration: 0.4, ease: SMOOTH_EASE }}
          className={cn(
            "absolute inset-0 z-10 h-full w-full border-0 bg-media-stage",
            isDragging && "pointer-events-none"
          )}
        />
      )}

      {/* Smart Gesture Shield (allows swipe/wheel switching while playing) */}
      {hasActiveGestureShield && (
        <div
          role="button"
          tabIndex={-1}
          aria-label={
            isPlaying
              ? "Tap to pause, swipe to switch tour"
              : "Tap to play, swipe to switch tour"
          }
          onPointerDown={handleShieldPointerDown}
          onPointerUp={handleShieldPointerUp}
          className={cn(
            "absolute inset-x-0 z-20 cursor-pointer touch-none",
            mode === "native-video" ? "inset-y-0" : "top-14 bottom-14"
          )}
        />
      )}

      {/* Perimeter Swipe & Wheel Rails for embeds without a live JS control bridge */}
      {needsEdgeSwipeRails && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 z-20 h-14 touch-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-14 left-0 z-20 w-7 touch-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-14 right-0 z-20 w-7 touch-none"
          />
        </>
      )}

      {/* Brief Frosted Tap-to-Play / Pause Feedback Indicator */}
      <AnimatePresence>
        {tapPulse && (
          <motion.div
            key={tapPulse}
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.12 }}
            transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            <span className="flex size-14 items-center justify-center rounded-full border border-media-foreground/30 bg-media-stage/70 text-media-foreground backdrop-blur-md">
              {tapPulse === "play" ? (
                <Play className="ml-0.5 size-5" strokeWidth={1.5} />
              ) : (
                <Pause className="size-5" strokeWidth={1.5} />
              )}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Architectural Frame Cover / Loading / Error Overlays */}
      <AnimatePresence mode="wait">
        {mode === "facade" && (
          <motion.button
            key="facade"
            type="button"
            onClick={handleFacadePlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: SMOOTH_EASE }}
            aria-label={`Play walkthrough: ${coverMeta.headline}`}
            className="group absolute inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-t from-media-stage/95 via-media-stage/35 to-media-stage/55 p-6 text-center"
          >
            {/* Architectural Hairline Inset Frame */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 rounded-[4px] border border-media-foreground/15 transition-colors duration-500 group-hover:border-media-foreground/30"
            />

            {/* Top Spacer (clears top utility bar) */}
            <div className="h-9 w-full shrink-0" />

            {/* Center Frosted Play Medallion */}
            <div className="relative z-10 flex flex-col items-center">
              <motion.span
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className="flex size-16 items-center justify-center rounded-full border border-media-foreground/45 bg-media-stage/60 text-media-foreground shadow-lg backdrop-blur-md transition-colors group-hover:border-media-foreground/70 group-hover:bg-media-stage/75"
              >
                <Play className="ml-0.5 size-6" strokeWidth={1.25} />
              </motion.span>
              <span className="mt-3.5 text-[10px] font-medium tracking-[0.26em] text-media-foreground/90 uppercase">
                Play {platformLabel} Tour
              </span>
            </div>

            {/* Bottom Framed Architectural Title Card */}
            <div className="relative z-10 w-full space-y-1.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-media-foreground/25 bg-media-stage/65 px-2 py-0.5 text-[9px] font-medium tracking-[0.2em] text-media-foreground uppercase backdrop-blur-sm">
                  {coverMeta.badge}
                </span>
                <span className="truncate text-[10px] tracking-[0.18em] text-media-muted uppercase">
                  {coverMeta.eyebrow}
                </span>
              </div>
              <p className="line-clamp-2 font-display text-2xl leading-tight text-media-foreground">
                {coverMeta.headline}
              </p>
              {coverMeta.priceLabel && (
                <p className="font-sans text-xs tracking-[0.12em] text-media-muted">
                  {coverMeta.priceLabel}
                </p>
              )}
            </div>
          </motion.button>
        )}

        {isLoadingVisual && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-media-stage/55 backdrop-blur-[2px]"
          >
            <Loader2
              className="size-7 animate-spin text-media-foreground/85"
              strokeWidth={1.25}
            />
            <span className="mt-3 text-[10px] tracking-[0.24em] text-media-muted uppercase">
              Loading {platformLabel} Tour
            </span>
          </motion.div>
        )}

        {mode === "fallback-link" && (
          <motion.div
            key="fallback-link"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: SMOOTH_EASE }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-end bg-gradient-to-t from-media-stage/95 via-media-stage/65 to-media-stage/25 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center"
          >
            <span className="text-[10px] tracking-[0.22em] text-media-muted uppercase">
              {coverMeta.eyebrow}
            </span>
            <p className="mt-1 font-display text-2xl text-media-foreground">
              {coverMeta.headline}
            </p>
            <p className="mt-1.5 max-w-[30ch] text-xs leading-relaxed text-media-muted">
              {isRateLimited
                ? `${platformLabel} temporarily rate-limited inline playback for this session. Open directly on ${platformLabel} or retry shortly.`
                : `This video could not stream inline. Retry below or open it directly on ${platformLabel}.`}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href={reel.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-media-foreground/40 bg-media-foreground px-5 py-2.5 text-xs font-medium tracking-[0.16em] text-media-stage uppercase transition-opacity hover:opacity-90"
              >
                Watch on {platformLabel}
                <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
              </a>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-full border border-media-foreground/30 bg-media-stage/70 px-4 py-2.5 text-xs font-medium tracking-[0.14em] text-media-foreground uppercase backdrop-blur-md transition-colors hover:bg-media-stage"
              >
                <RotateCcw className="size-3.5" strokeWidth={1.5} />
                Retry
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Frosted Control Bar (Play/Mute + Platform Link + Fullscreen Toggle) */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2",
          isFullscreen
            ? "px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3"
            : "p-3"
        )}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          {(mode === "native-video" ||
            (playerApiReady && mode === "ready")) && (
            <>
              <button
                type="button"
                onClick={() => handleTogglePlay(false)}
                aria-label={isPlaying ? "Pause video" : "Play video"}
                className="flex size-8 items-center justify-center rounded-full border border-media-foreground/20 bg-media-stage/65 text-media-foreground backdrop-blur-md transition-colors hover:bg-media-stage/90"
              >
                {isPlaying ? (
                  <Pause className="size-3.5" strokeWidth={1.5} />
                ) : (
                  <Play className="ml-0.5 size-3.5" strokeWidth={1.5} />
                )}
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? "Unmute video" : "Mute video"}
                className="flex size-8 items-center justify-center rounded-full border border-media-foreground/20 bg-media-stage/65 text-media-foreground backdrop-blur-md transition-colors hover:bg-media-stage/90"
              >
                {isMuted ? (
                  <VolumeX className="size-3.5" strokeWidth={1.5} />
                ) : (
                  <Volume2 className="size-3.5" strokeWidth={1.5} />
                )}
              </button>
            </>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <a
            href={reel.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open original post on ${platformLabel}`}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-media-foreground/20 bg-media-stage/65 px-3 text-[10px] tracking-[0.18em] text-media-foreground uppercase backdrop-blur-md transition-colors hover:bg-media-stage/90"
          >
            {platformLabel}
            <ArrowUpRight className="size-3" strokeWidth={1.5} />
          </a>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit fullscreen (Esc)" : "Fullscreen (F)"}
              className="flex size-8 items-center justify-center rounded-full border border-media-foreground/20 bg-media-stage/65 text-media-foreground backdrop-blur-md transition-colors hover:bg-media-stage/90"
            >
              {isFullscreen ? (
                <Minimize2 className="size-3.5" strokeWidth={1.5} />
              ) : (
                <Maximize2 className="size-3.5" strokeWidth={1.5} />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}