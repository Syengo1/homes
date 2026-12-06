"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { useQueryState } from "nuqs";
import {
  ArrowUpRight,
  Building2,
  ChevronDown,
  ChevronUp,
  Film,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { getReelCoverCandidates, getReelCoverMeta } from "../cover";
import { TikTokFacadePlayer } from "./tiktok-facade-player";
import { LinkedListingPanel } from "./linked-listing-panel";
import type { ShowroomContactConfig, ShowroomReel } from "../types";

interface ReelsShowroomProps {
  reels: ShowroomReel[];
  contact: ShowroomContactConfig;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

const STAGE_VARIANTS = {
  enter: (direction: number) => ({
    y: direction >= 0 ? "100%" : "-100%",
    opacity: 0.35,
    scale: 0.96,
  }),
  center: {
    y: "0%",
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    y: direction >= 0 ? "-100%" : "100%",
    opacity: 0.25,
    scale: 0.96,
  }),
};

const STAGE_SPRING = {
  type: "spring",
  stiffness: 260,
  damping: 30,
  mass: 0.9,
} as const;

const WHEEL_THRESHOLD_PX = 70;
const TRANSITION_LOCK_MS = 640;
const GESTURE_RESET_GAP_MS = 140;

function RailThumbnail({ reel }: { reel: ShowroomReel }) {
  const candidates = useMemo(() => getReelCoverCandidates(reel), [reel]);
  const [imgIdx, setImgIdx] = useState(0);
  const src = candidates[imgIdx] ?? null;

  if (src) {
    return (
      <Image
        src={src}
        alt={reel.title}
        fill
        onError={() => setImgIdx((i) => i + 1)}
        sizes="48px"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }

  return (
    <div
      className="flex h-full w-full items-center justify-center text-media-foreground/45"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 35%, color-mix(in oklab, var(--media-foreground) 18%, transparent), transparent 72%)",
      }}
    >
      <svg width="16" height="14" viewBox="0 0 36 30" fill="none" aria-hidden="true">
        <path
          d="M2 15.5L18 3L34 15.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
        <rect x="14.5" y="14" width="3" height="3" fill="currentColor" />
        <rect x="18.8" y="14" width="3" height="3" fill="currentColor" />
      </svg>
    </div>
  );
}

export function ReelsShowroom({ reels, contact }: ReelsShowroomProps) {
  const reducedMotion = useReducedMotion();
  const [tourParam, setTourParam] = useQueryState("tour", {
    history: "replace",
    shallow: true,
  });

  const initialIndex = useMemo(() => {
    if (!tourParam) return 0;
    const found = reels.findIndex(
      (r) => r.id === tourParam || r.externalId === tourParam
    );
    return found >= 0 ? found : 0;
  }, [reels, tourParam]);

  const [[activeIndex, direction], setStep] = useState<[number, number]>([
    initialIndex,
    0,
  ]);
  const [activeListingIndex, setActiveListingIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [autoplayEnabled, setAutoplayEnabled] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const showroomRef = useRef<HTMLElement | null>(null);
  const railItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const outerTouchRef = useRef<{
    x: number;
    y: number;
    time: number;
  } | null>(null);
  const wheelStateRef = useRef({
    accumulated: 0,
    lastEventTime: 0,
    lastAbsDelta: 0,
    lockedUntil: 0,
    inInertiaTail: false,
  });

  const activeReel = reels[activeIndex];

  const handleUserActivate = useCallback(() => {
    setAutoplayEnabled(true);
  }, []);

  const exitFullscreen = useCallback(async () => {
    setIsFullscreen(false);
    const doc = document as FullscreenDocument;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore if document is no longer fullscreen
      }
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDocument;

    if (isFullscreen) {
      await exitFullscreen();
      return;
    }

    // Always enable viewport fullscreen first (guarantees seamless fullscreen on iOS Safari)
    setMobileSheetOpen(false);
    setIsFullscreen(true);

    // Upgrade to native OS fullscreen on Desktop & Android browsers that support it
    const el = showroomRef.current as FullscreenElement | null;
    if (!el || doc.fullscreenElement || doc.webkitFullscreenElement) return;

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: "hide" });
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Fallback to CSS viewport fullscreen cleanly without interrupting playback
    }
  }, [exitFullscreen, isFullscreen]);

  // Sync state when user exits native fullscreen via Esc or OS back gesture
  useEffect(() => {
    const doc = document as FullscreenDocument;
    const onFullscreenChange = () => {
      const nativeActive = Boolean(
        doc.fullscreenElement || doc.webkitFullscreenElement
      );
      if (!nativeActive) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, []);

  // Lock page scrolling & hide underlying fixed chrome while in fullscreen cinema
  useEffect(() => {
    const root = document.documentElement;
    if (isFullscreen) {
      root.classList.add("ph-cinema-fullscreen");
    } else {
      root.classList.remove("ph-cinema-fullscreen");
    }
    return () => {
      root.classList.remove("ph-cinema-fullscreen");
    };
  }, [isFullscreen]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (
        nextIndex < 0 ||
        nextIndex >= reels.length ||
        nextIndex === activeIndex
      ) {
        return;
      }
      const nextDirection = nextIndex > activeIndex ? 1 : -1;
      setStep([nextIndex, nextDirection]);
      setActiveListingIndex(0);
      void setTourParam(reels[nextIndex].id);
      showroomRef.current?.focus({ preventScroll: true });
    },
    [activeIndex, reels, setTourParam]
  );

  const goNext = useCallback(() => {
    if (activeIndex < reels.length - 1) goToIndex(activeIndex + 1);
  }, [activeIndex, goToIndex, reels.length]);

  const goPrev = useCallback(() => {
    if (activeIndex > 0) goToIndex(activeIndex - 1);
  }, [activeIndex, goToIndex]);

  // Keep active playlist item softly centered inside the desktop left rail
  useEffect(() => {
    if (isFullscreen) return;
    const activeBtn = railItemRefs.current[activeIndex];
    activeBtn?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIndex, isFullscreen]);

  // Keyboard navigation (ArrowUp / ArrowDown / J / K / M / F / Escape)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (mobileSheetOpen) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        goPrev();
      } else if (event.key.toLowerCase() === "m") {
        setIsMuted((prev) => !prev);
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        void toggleFullscreen();
      } else if (event.key === "Escape" && isFullscreen) {
        void exitFullscreen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    exitFullscreen,
    goNext,
    goPrev,
    isFullscreen,
    mobileSheetOpen,
    toggleFullscreen,
  ]);

  // Non-passive wheel / precision touchpad listener with inertia-tail guard
  useEffect(() => {
    const el = showroomRef.current;
    if (!el || reels.length <= 1) return;

    const handleWheel = (event: WheelEvent) => {
      if (mobileSheetOpen) return;

      const target = event.target as HTMLElement | null;
      if (!isFullscreen && target?.closest('[data-scroll-zone="independent"]')) {
        return;
      }

      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) * 1.15) {
        return;
      }

      event.preventDefault();

      const scale =
        event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 400 : 1;
      const deltaY = event.deltaY * scale;
      const absDelta = Math.abs(deltaY);
      if (absDelta < 2) return;

      const now = performance.now();
      const ws = wheelStateRef.current;
      const gap = now - ws.lastEventTime;

      if (gap > GESTURE_RESET_GAP_MS) {
        ws.accumulated = 0;
        ws.inInertiaTail = false;
      }

      if (ws.inInertiaTail) {
        const isDecayingMomentum = absDelta <= ws.lastAbsDelta + 6;
        ws.lastEventTime = now;
        ws.lastAbsDelta = absDelta;
        if (now < ws.lockedUntil || isDecayingMomentum) {
          return;
        }
        ws.inInertiaTail = false;
        ws.accumulated = 0;
      }

      if (now < ws.lockedUntil) {
        ws.lastEventTime = now;
        ws.lastAbsDelta = absDelta;
        return;
      }

      ws.accumulated += deltaY;
      ws.lastEventTime = now;
      ws.lastAbsDelta = absDelta;

      if (Math.abs(ws.accumulated) >= WHEEL_THRESHOLD_PX) {
        const dir = ws.accumulated > 0 ? 1 : -1;
        ws.accumulated = 0;
        ws.lockedUntil = now + TRANSITION_LOCK_MS;
        ws.inInertiaTail = true;

        if (dir > 0) goNext();
        else goPrev();
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [goNext, goPrev, isFullscreen, mobileSheetOpen, reels.length]);

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    setIsDragging(false);
    if (mobileSheetOpen) return;

    const absX = Math.abs(info.offset.x);
    const absY = Math.abs(info.offset.y);
    const absVy = Math.abs(info.velocity.y);

    if (absX > absY * 0.75) return;

    const isIntentionalDrag = absY >= 72;
    const isIntentionalFlick = absVy >= 460 && absY >= 26;

    if (!isIntentionalDrag && !isIntentionalFlick) return;

    if (info.offset.y < 0) goNext();
    else goPrev();
  };

  const handleOuterTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (mobileSheetOpen || event.touches.length !== 1) return;
    const target = event.target as HTMLElement | null;
    if (
      target?.closest('[data-scroll-zone="independent"]') ||
      target?.closest('[data-stage-drag="true"]')
    ) {
      outerTouchRef.current = null;
      return;
    }

    const touch = event.touches[0];
    outerTouchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: performance.now(),
    };
  };

  const handleOuterTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = outerTouchRef.current;
    outerTouchRef.current = null;
    if (!start || mobileSheetOpen || event.changedTouches.length !== 1) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const elapsed = Math.max(1, performance.now() - start.time);
    const velocity = (absY / elapsed) * 1000;

    if (absX > absY * 0.75) return;

    const isIntentionalSwipe = absY >= 64 || (velocity >= 460 && absY >= 28);
    if (!isIntentionalSwipe) return;

    if (dy < 0) goNext();
    else goPrev();
  };

  if (!activeReel) {
    return (
      <section className="mx-auto flex min-h-[70dvh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <Film className="size-10 text-muted-foreground" strokeWidth={1} />
        <h1 className="mt-6 font-display text-3xl text-foreground">
          Private Video Tours Arriving Soon
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Explore our curated residences or watch Purity Homes walkthroughs
          directly on TikTok.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/listings"
            className={cn(
              buttonVariants(),
              "rounded-sm tracking-[0.14em] uppercase"
            )}
          >
            Browse Listings
          </Link>
          <a
            href={contact.tiktokProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-sm tracking-[0.14em] uppercase"
            )}
          >
            Visit {contact.tiktokHandle}
            <ArrowUpRight className="ml-1.5 size-3.5" strokeWidth={1.25} />
          </a>
        </div>
      </section>
    );
  }

  const primaryLinkedListing =
    activeReel.linkedListings[activeListingIndex] ??
    activeReel.linkedListings[0] ??
    null;

  return (
    <section
      ref={showroomRef}
      tabIndex={-1}
      aria-label="Property Video Tours Showroom"
      data-ph-stop-scroll=""
      data-lenis-prevent=""
      onTouchStart={handleOuterTouchStart}
      onTouchEnd={handleOuterTouchEnd}
      className={cn(
        "flex flex-col overflow-hidden outline-none",
        isFullscreen
          ? "fixed inset-0 z-[100] h-dvh w-screen max-w-none bg-media-stage p-0"
          : "sticky top-[68px] mx-auto h-[calc(100dvh-68px)] w-full max-w-[1440px] px-3 py-2.5 sm:px-6 min-[810px]:top-[96px] min-[810px]:h-[calc(100dvh-96px)] lg:px-10 lg:py-5"
      )}
    >
      {/* Compact Editorial Bar (hidden in fullscreen cinema) */}
      <div
        className={cn(
          "mb-2.5 flex shrink-0 items-end justify-between border-b border-border pb-2.5 lg:mb-5 lg:pb-3",
          isFullscreen && "hidden"
        )}
      >
        <div>
          <p className="text-[10px] font-medium tracking-[0.26em] text-muted-foreground uppercase">
            Purity Homes Cinema
          </p>
          <h1 className="mt-0.5 hidden font-display text-2xl text-foreground sm:block lg:text-3xl">
            Curated Video Walkthroughs
          </h1>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {autoplayEnabled && (
            <button
              type="button"
              onClick={() => setAutoplayEnabled(false)}
              title="Click to disable continuous autoplay on scroll"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-medium tracking-[0.16em] text-foreground uppercase transition-colors hover:bg-muted"
            >
              <span className="size-1.5 rounded-full bg-primary" />
              Autoplay
            </button>
          )}
          <span className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase sm:hidden">
            Swipe ↑↓
          </span>
          <span className="hidden text-[10px] tracking-[0.18em] text-muted-foreground uppercase md:inline">
            Scroll or ↑↓ to step
          </span>
          <span className="text-xs font-medium tracking-[0.2em] text-muted-foreground tabular-nums">
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(reels.length).padStart(2, "0")}
          </span>
          <a
            href={contact.tiktokProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1 text-xs tracking-[0.16em] text-foreground uppercase underline-offset-4 hover:underline sm:inline-flex"
          >
            {contact.tiktokHandle}
            <ArrowUpRight className="size-3.5" strokeWidth={1.25} />
          </a>
        </div>
      </div>

      {/* Main Layout Container (keeps DOM tree identical across fullscreen transitions so video never remounts) */}
      <div
        className={cn(
          "min-h-0 flex-1",
          isFullscreen
            ? "flex h-full w-full items-center justify-center"
            : "grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[235px_auto_1fr] lg:gap-8 xl:grid-cols-[260px_auto_1fr]"
        )}
      >
        {/* Left: Independently Scrollable Filmstrip Playlist (Desktop) */}
        <aside
          aria-label="Tour playlist"
          data-scroll-zone="independent"
          data-lenis-prevent=""
          className={cn(
            "min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain pr-2",
            isFullscreen ? "hidden" : "hidden lg:flex"
          )}
        >
          {reels.map((reel, idx) => {
            const isActive = idx === activeIndex;
            const meta = getReelCoverMeta(reel);

            return (
              <button
                key={reel.id}
                ref={(el) => {
                  railItemRefs.current[idx] = el;
                }}
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => goToIndex(idx)}
                className={cn(
                  "group relative flex shrink-0 items-center gap-3 rounded-sm border p-2 text-left transition-colors",
                  isActive
                    ? "border-foreground/45 bg-card shadow-xs"
                    : "border-transparent bg-transparent hover:border-border hover:bg-muted/50"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="active-tour-indicator"
                    transition={STAGE_SPRING}
                    className="absolute inset-y-2 left-0 w-[2px] bg-primary"
                  />
                )}

                <div className="relative aspect-[9/14] w-11 shrink-0 overflow-hidden rounded-[2px] bg-media-stage">
                  <RailThumbnail reel={reel} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {meta.headline}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {reel.linkedListings[0]?.locationLabel ??
                      "Video Walkthrough"}
                  </p>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Center: Fixed 9:16 Cinema Stage + Stepper */}
        <div
          className={cn(
            "relative flex min-h-0 items-center justify-center",
            isFullscreen ? "h-full w-full" : "mx-auto w-full lg:w-auto"
          )}
        >
          <div
            className={cn(
              "relative overflow-hidden",
              isFullscreen
                ? "h-full w-full max-h-full max-w-full rounded-none sm:w-auto sm:aspect-[9/16] landscape:w-auto landscape:aspect-[9/16]"
                : "aspect-[9/16] h-full max-h-[76dvh] max-w-[min(100%,420px)] rounded-lg"
            )}
          >
            <AnimatePresence
              initial={false}
              custom={direction}
              mode="popLayout"
            >
              <motion.div
                key={activeReel.id}
                data-stage-drag="true"
                custom={direction}
                variants={reducedMotion ? undefined : STAGE_VARIANTS}
                initial={reducedMotion ? { opacity: 0 } : "enter"}
                animate={reducedMotion ? { opacity: 1 } : "center"}
                exit={reducedMotion ? { opacity: 0 } : "exit"}
                transition={reducedMotion ? { duration: 0.2 } : STAGE_SPRING}
                drag={reels.length > 1 ? "y" : false}
                dragDirectionLock
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={0.22}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                className="absolute inset-0 touch-none"
              >
                <TikTokFacadePlayer
                  reel={activeReel}
                  autoActivate={
                    Boolean(activeReel.fallbackVideoUrl) || autoplayEnabled
                  }
                  autoActivateDelayMs={autoplayEnabled ? 350 : 0}
                  isMuted={isMuted}
                  isDragging={isDragging}
                  isFullscreen={isFullscreen}
                  onToggleMute={() => setIsMuted((prev) => !prev)}
                  onToggleFullscreen={() => void toggleFullscreen()}
                  onUserActivate={handleUserActivate}
                />
              </motion.div>
            </AnimatePresence>

            {/* Right-Edge Floating Stepper (shown on mobile & inside fullscreen) */}
            {(reels.length > 1 || (isFullscreen && primaryLinkedListing)) && (
              <div
                className={cn(
                  "absolute top-1/2 right-2.5 z-30 flex -translate-y-1/2 flex-col items-center gap-2",
                  !isFullscreen && "sm:hidden"
                )}
              >
                {reels.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={activeIndex === 0}
                      aria-label="Previous tour"
                      className="flex size-9 items-center justify-center rounded-full border border-media-foreground/25 bg-media-stage/70 text-media-foreground backdrop-blur-md transition-opacity hover:bg-media-stage/90 disabled:opacity-30"
                    >
                      <ChevronUp className="size-4" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={activeIndex === reels.length - 1}
                      aria-label="Next tour"
                      className="flex size-9 items-center justify-center rounded-full border border-media-foreground/25 bg-media-stage/70 text-media-foreground backdrop-blur-md transition-opacity hover:bg-media-stage/90 disabled:opacity-30"
                    >
                      <ChevronDown className="size-4" strokeWidth={1.5} />
                    </button>
                  </>
                )}

                {isFullscreen && primaryLinkedListing && (
                  <Link
                    href={`/listings/${primaryLinkedListing.slug}`}
                    onClick={() => void exitFullscreen()}
                    title={`Explore ${primaryLinkedListing.title}`}
                    aria-label={`Explore ${primaryLinkedListing.title}`}
                    className="mt-1 flex size-9 items-center justify-center rounded-full border border-media-foreground/30 bg-media-foreground text-media-stage shadow-md transition-opacity hover:opacity-90"
                  >
                    <Building2 className="size-4" strokeWidth={1.5} />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Vertical Step Controls (Tablet & Desktop — beside the 9:16 frame) */}
          <div
            className={cn(
              "ml-3 flex-col items-center gap-2",
              isFullscreen ? "hidden" : "hidden sm:flex"
            )}
          >
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={goPrev}
              disabled={activeIndex === 0}
              aria-label="Previous tour"
              className="size-10 rounded-full bg-card/85 backdrop-blur-sm"
            >
              <ChevronUp className="size-4" strokeWidth={1.25} />
            </Button>

            {reels.length > 1 && (
              <div
                aria-hidden="true"
                className="my-1 flex flex-col items-center gap-1"
              >
                {reels.map((r, idx) => (
                  <span
                    key={r.id}
                    className={cn(
                      "w-1 rounded-full transition-all duration-300",
                      idx === activeIndex ? "h-4 bg-primary" : "h-1 bg-border"
                    )}
                  />
                ))}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={goNext}
              disabled={activeIndex === reels.length - 1}
              aria-label="Next tour"
              className="size-10 rounded-full bg-card/85 backdrop-blur-sm"
            >
              <ChevronDown className="size-4" strokeWidth={1.25} />
            </Button>
          </div>
        </div>

        {/* Right: Independently Scrollable Architectural Listing Dossier (Desktop) */}
        <div
          data-scroll-zone="independent"
          data-lenis-prevent=""
          className={cn(
            "min-h-0 flex-col overflow-hidden rounded-sm border border-border bg-card p-6 xl:p-8",
            isFullscreen ? "hidden" : "hidden lg:flex"
          )}
        >
          <LinkedListingPanel
            reel={activeReel}
            contact={contact}
            activeListingIndex={activeListingIndex}
            onSelectListingIndex={setActiveListingIndex}
          />
        </div>
      </div>

      {/* Mobile Residence Dock Bar (sits cleanly BELOW the video; hidden in fullscreen) */}
      <div
        className={cn(
          "mt-2.5 flex shrink-0 flex-col gap-1.5",
          isFullscreen ? "hidden" : "lg:hidden"
        )}
      >
        <div className="mx-auto w-full max-w-[420px]">
          <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
            <SheetTrigger
              type="button"
              className="flex w-full items-center justify-between gap-3 rounded-sm border border-border bg-card px-3.5 py-2.5 text-left text-foreground shadow-xs transition-colors hover:bg-muted/60"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Building2
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.25}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium tracking-wide text-foreground">
                    {primaryLinkedListing?.title ?? activeReel.title}
                  </p>
                  <p className="truncate text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                    {primaryLinkedListing
                      ? `${primaryLinkedListing.locationLabel} • View Residence`
                      : "View Tour Details"}
                  </p>
                </div>
              </div>
              <ArrowUpRight
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.25}
              />
            </SheetTrigger>

            <SheetContent
              side="bottom"
              data-scroll-zone="independent"
              data-lenis-prevent=""
              className="max-h-[85dvh] overflow-y-auto px-6 pb-8"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Linked Residence Details</SheetTitle>
              </SheetHeader>
              <div className="pt-4">
                <LinkedListingPanel
                  reel={activeReel}
                  contact={contact}
                  activeListingIndex={activeListingIndex}
                  onSelectListingIndex={setActiveListingIndex}
                  inSheet
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Mobile Progress Dots with Comfortable Touch Hit Area */}
        {reels.length > 1 && (
          <div className="flex items-center justify-center gap-1">
            {reels.map((reel, idx) => (
              <button
                key={reel.id}
                type="button"
                onClick={() => goToIndex(idx)}
                aria-label={`Jump to tour ${idx + 1}`}
                className="flex items-center justify-center px-1 py-1.5"
              >
                <span
                  className={cn(
                    "block h-1 rounded-full transition-all duration-300",
                    idx === activeIndex
                      ? "w-6 bg-primary"
                      : "w-1.5 bg-border hover:bg-muted-foreground"
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}