// src/features/media-player/components/reels-showroom.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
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
import { TikTokFacadePlayer } from "./tiktok-facade-player";
import { LinkedListingPanel } from "./linked-listing-panel";
import type { ShowroomContactConfig, ShowroomReel } from "../types";

interface ReelsShowroomProps {
  reels: ShowroomReel[];
  contact: ShowroomContactConfig;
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

const WHEEL_THRESHOLD_PX = 75;
const TRANSITION_LOCK_MS = 680;
const GESTURE_RESET_GAP_MS = 140;

export function ReelsShowroom({ reels, contact }: ReelsShowroomProps) {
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
  // Start muted by default for reliable browser autoplay; user can unmute anytime
  const [isMuted, setIsMuted] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const railItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wheelStateRef = useRef({
    accumulated: 0,
    lastEventTime: 0,
    lastAbsDelta: 0,
    lockedUntil: 0,
    inInertiaTail: false,
  });

  const activeReel = reels[activeIndex];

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
    const activeBtn = railItemRefs.current[activeIndex];
    activeBtn?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIndex]);

  // Keyboard navigation (ArrowUp / ArrowDown / J / K / M to mute)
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
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, mobileSheetOpen]);

  // Intentional Wheel / Precision Touchpad handler with inertia-tail guard
  const handleShowroomWheel = useCallback(
    (event: React.WheelEvent<HTMLElement>) => {
      if (mobileSheetOpen || reels.length <= 1) return;

      // Allow left playlist rail & right listing dossier to scroll independently
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-scroll-zone="independent"]')) {
        return;
      }

      // Reject horizontal-dominant / accidental diagonal gestures
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) * 1.15) {
        return;
      }

      const scale =
        event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 400 : 1;
      const deltaY = event.deltaY * scale;
      const absDelta = Math.abs(deltaY);
      if (absDelta < 2) return;

      const now = performance.now();
      const ws = wheelStateRef.current;
      const gap = now - ws.lastEventTime;

      // Quiet gap indicates a brand-new intentional user gesture
      if (gap > GESTURE_RESET_GAP_MS) {
        ws.accumulated = 0;
        ws.inInertiaTail = false;
      }

      // Ignore lingering trackpad momentum tail from the previous flick
      if (ws.inInertiaTail) {
        const isDecayingMomentum = absDelta <= ws.lastAbsDelta + 6;
        ws.lastEventTime = now;
        ws.lastAbsDelta = absDelta;
        if (now < ws.lockedUntil || isDecayingMomentum) {
          return;
        }
        // Distinct new acceleration spike after lock window -> treat as intentional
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
    },
    [goNext, goPrev, mobileSheetOpen, reels.length]
  );

  // Anti-mistouch touch & pointer vertical swipe
  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (mobileSheetOpen) return;

    const absX = Math.abs(info.offset.x);
    const absY = Math.abs(info.offset.y);
    const absVy = Math.abs(info.velocity.y);

    // Reject accidental diagonal brushes or tiny micro-twitches
    if (absX > absY * 0.75) return;

    const isIntentionalDrag = absY >= 88;
    const isIntentionalFlick = absVy >= 520 && absY >= 32;

    if (!isIntentionalDrag && !isIntentionalFlick) return;

    if (info.offset.y < 0) goNext();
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
      aria-label="Property Video Tours Showroom"
      data-ph-stop-scroll=""
      data-lenis-prevent=""
      onWheel={handleShowroomWheel}
      className="sticky top-[68px] mx-auto flex h-[calc(100dvh-68px)] w-full max-w-[1440px] flex-col overflow-hidden px-4 py-3 sm:px-6 min-[810px]:top-[96px] min-[810px]:h-[calc(100dvh-96px)] lg:px-10 lg:py-5"
    >
      {/* Compact Editorial Bar — never collides with fixed Navbar */}
      <div className="mb-3 flex shrink-0 items-end justify-between border-b border-border pb-3 lg:mb-5">
        <div>
          <p className="text-[10px] font-medium tracking-[0.26em] text-muted-foreground uppercase">
            Purity Homes Cinema
          </p>
          <h1 className="mt-0.5 font-display text-xl text-foreground sm:text-2xl lg:text-3xl">
            Curated Video Walkthroughs
          </h1>
        </div>

        <div className="flex items-center gap-4">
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

      {/* Main 3-Column Viewport-Locked Stage */}
      <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-6 lg:grid-cols-[235px_auto_1fr] lg:gap-8 xl:grid-cols-[260px_auto_1fr]">
        {/* Left: Independently Scrollable Filmstrip Playlist (Desktop) */}
        <aside
          aria-label="Tour playlist"
          data-scroll-zone="independent"
          data-lenis-prevent=""
          className="hidden min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain pr-2 lg:flex"
        >
          {reels.map((reel, idx) => {
            const isActive = idx === activeIndex;
            const linkedTitle = reel.linkedListings[0]?.title;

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
                  {reel.posterUrl ? (
                    <Image
                      src={reel.posterUrl}
                      alt={reel.title}
                      fill
                      sizes="48px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-media-muted">
                      <Film className="size-3.5" strokeWidth={1.25} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {linkedTitle || reel.title}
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

        {/* Center: Fixed 9:16 TikTok Cinema Stage */}
        <div className="relative mx-auto flex min-h-0 w-full items-center justify-center lg:w-auto">
          <div className="relative h-full max-h-[76dvh] aspect-[9/16] max-w-[min(100%,420px)] overflow-hidden rounded-lg">
            <AnimatePresence
              initial={false}
              custom={direction}
              mode="popLayout"
            >
              <motion.div
                key={activeReel.id}
                custom={direction}
                variants={STAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={STAGE_SPRING}
                drag="y"
                dragDirectionLock
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={
                  (activeIndex === 0 && direction <= 0) ||
                  (activeIndex === reels.length - 1 && direction >= 0)
                    ? 0.08
                    : 0.2
                }
                onDragEnd={handleDragEnd}
                className="absolute inset-0 touch-none"
              >
                <TikTokFacadePlayer
                  reel={activeReel}
                  autoActivate={Boolean(activeReel.fallbackVideoUrl)}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted((prev) => !prev)}
                />
              </motion.div>
            </AnimatePresence>

            {/* Mobile Floating Linked-Property Trigger Pill */}
            <div className="absolute inset-x-3 bottom-3 z-30 lg:hidden">
              <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
                <SheetTrigger
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-sm border border-media-foreground/20 bg-media-stage/85 px-4 py-3 text-left text-media-foreground backdrop-blur-md transition-colors hover:bg-media-stage"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Building2
                      className="size-4 shrink-0 text-media-muted"
                      strokeWidth={1.25}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium tracking-wide">
                        {primaryLinkedListing?.title ?? activeReel.title}
                      </p>
                      <p className="truncate text-[10px] tracking-[0.14em] text-media-muted uppercase">
                        {primaryLinkedListing
                          ? `${primaryLinkedListing.locationLabel} • View Residence`
                          : "View Tour Details"}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0" strokeWidth={1.25} />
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
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Vertical Step Controls (Desktop & Tablet) */}
          <div className="ml-3 hidden flex-col items-center gap-2 sm:flex">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={goPrev}
              disabled={activeIndex === 0}
              aria-label="Previous tour"
              className="size-10 rounded-full bg-card/80 backdrop-blur-sm"
            >
              <ChevronUp className="size-4" strokeWidth={1.25} />
            </Button>

            {/* Compact Progress Bar */}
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
                      idx === activeIndex
                        ? "h-4 bg-primary"
                        : "h-1 bg-border"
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
              className="size-10 rounded-full bg-card/80 backdrop-blur-sm"
            >
              <ChevronDown className="size-4" strokeWidth={1.25} />
            </Button>
          </div>
        </div>

        {/* Right: Independently Scrollable Architectural Listing Dossier (Desktop) */}
        <div
          data-scroll-zone="independent"
          data-lenis-prevent=""
          className="hidden min-h-0 flex-col overflow-hidden rounded-sm border border-border bg-card p-6 lg:flex xl:p-8"
        >
          <LinkedListingPanel
            reel={activeReel}
            contact={contact}
            activeListingIndex={activeListingIndex}
            onSelectListingIndex={setActiveListingIndex}
          />
        </div>
      </div>

      {/* Mobile Dot Progress Indicator */}
      {reels.length > 1 && (
        <div className="mt-2.5 flex shrink-0 items-center justify-center gap-1.5 lg:hidden">
          {reels.map((reel, idx) => (
            <button
              key={reel.id}
              type="button"
              onClick={() => goToIndex(idx)}
              aria-label={`Jump to tour ${idx + 1}`}
              className={cn(
                "h-1 rounded-full transition-all duration-300",
                idx === activeIndex
                  ? "w-6 bg-primary"
                  : "w-1.5 bg-border hover:bg-muted-foreground"
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}