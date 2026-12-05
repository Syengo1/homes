// src/features/media-player/components/tiktok-facade-player.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { buildTikTokPlayerUrl } from "@/lib/media/tiktok";
import type { ShowroomReel } from "../types";

type PlayerMode =
  | "native-video"
  | "facade"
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
  isMuted: boolean;
  onToggleMute: () => void;
}

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

function buildEmbedUrl(reel: ShowroomReel): string {
  if (reel.platform === "youtube") {
    const params = new URLSearchParams({
      autoplay: "1",
      mute: "1",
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

export function TikTokFacadePlayer({
  reel,
  autoActivate = false,
  isMuted,
  onToggleMute,
}: TikTokFacadePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerApiReadyRef = useRef(false);

  const hasNativeVideo = Boolean(reel.fallbackVideoUrl);

  const [mode, setMode] = useState<PlayerMode>(() => {
    if (hasNativeVideo) return "native-video";
    return autoActivate ? "loading" : "facade";
  });
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [playerApiReady, setPlayerApiReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(hasNativeVideo);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const isTikTok = reel.platform === "tiktok";
  const platformLabel = getPlatformLabel(reel.platform);
  const embedUrl = buildEmbedUrl(reel);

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

  const handleTogglePlay = () => {
    if (mode === "native-video" && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (mode === "facade") {
      setMode("loading");
      return;
    }

    if (playerApiReady) {
      postToTikTok(isPlaying ? "pause" : "play");
      setIsPlaying((prev) => !prev);
    }
  };

  const handleRetry = () => {
    playerApiReadyRef.current = false;
    setPlayerApiReady(false);
    setIframeLoaded(false);
    setIsRateLimited(false);
    setRetryCount((c) => c + 1);
    setMode("loading");
  };

  const isIframeVisible = mode === "ready" || iframeLoaded;

  return (
    <div
      data-cursor="native"
      className="relative h-full w-full overflow-hidden rounded-lg border border-border bg-media-stage shadow-2xl"
    >
      {/* Cached Poster Underlay */}
      {reel.posterUrl && (
        <Image
          src={reel.posterUrl}
          alt={reel.title}
          fill
          loading="eager"
          sizes="(max-width: 768px) 100vw, 430px"
          className="object-cover"
        />
      )}

      {/* Tier 1: Direct Native MP4/WebM Clip (Instant, Zero Rate Limits) */}
      {mode === "native-video" && reel.fallbackVideoUrl && (
        <motion.video
          ref={videoRef}
          src={reel.fallbackVideoUrl}
          poster={reel.posterUrl ?? undefined}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          onClick={handleTogglePlay}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: SMOOTH_EASE }}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer object-cover"
        />
      )}

      {/* Tier 2: Embedded Social Video Player (allowFullScreen removed to clear warning) */}
      {(mode === "loading" || mode === "ready") && (
        <motion.iframe
          key={`${reel.id}-${retryCount}`}
          ref={iframeRef}
          src={embedUrl}
          title={reel.title}
          onLoad={handleIframeLoad}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          initial={{ opacity: 0 }}
          animate={{ opacity: isIframeVisible ? 1 : 0 }}
          transition={{ duration: 0.4, ease: SMOOTH_EASE }}
          className="absolute inset-0 z-10 h-full w-full border-0 bg-media-stage"
        />
      )}

      {/* Facade / Loading / Error Overlays */}
      <AnimatePresence mode="wait">
        {mode === "facade" && (
          <motion.button
            key="facade"
            type="button"
            onClick={() => setMode("loading")}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: SMOOTH_EASE }}
            aria-label={`Play walkthrough: ${reel.title}`}
            className="group absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-t from-media-stage/85 via-media-stage/35 to-media-stage/30 p-6 text-center"
          >
            <motion.span
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 360, damping: 24 }}
              className="flex size-16 items-center justify-center rounded-full border border-media-foreground/45 bg-media-stage/70 text-media-foreground backdrop-blur-md"
            >
              <Play className="ml-0.5 size-6" strokeWidth={1.25} />
            </motion.span>
            <span className="mt-4 text-[11px] font-medium tracking-[0.22em] text-media-foreground/95 uppercase">
              Play {platformLabel} Tour
            </span>
          </motion.button>
        )}

        {mode === "loading" && !iframeLoaded && (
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
            className="absolute inset-0 z-20 flex flex-col items-center justify-end bg-gradient-to-t from-media-stage/95 via-media-stage/60 to-media-stage/20 p-6 text-center"
          >
            <p className="font-display text-xl text-media-foreground">
              {reel.title}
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

      {/* Top Subtle Control Bar */}
      {(mode === "native-video" || mode === "ready" || mode === "facade") && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between p-3">
          <div className="pointer-events-auto flex items-center gap-1.5">
            {(mode === "native-video" || (playerApiReady && mode === "ready")) && (
              <>
                <button
                  type="button"
                  onClick={handleTogglePlay}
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

          <a
            href={reel.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open original post on ${platformLabel}`}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-media-foreground/20 bg-media-stage/65 px-3 py-1 text-[10px] tracking-[0.18em] text-media-foreground uppercase backdrop-blur-md transition-colors hover:bg-media-stage/90"
          >
            {platformLabel}
            <ArrowUpRight className="size-3" strokeWidth={1.5} />
          </a>
        </div>
      )}
    </div>
  );
}