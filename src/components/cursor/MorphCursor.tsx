"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { motion, useMotionValue, useSpring } from "motion/react";
import { STUDIO_DISABLED_PREFIXES } from "@/lib/constants";
import { EASINGS } from "@/lib/motion";

type CursorState = "hidden" | "dot" | "link" | "label";

const LINK_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label, summary';

const ARROW_SIZE = 12;
const ARROW_GAP = 6;
const PAD_Y = 7;
const PAD_X = 11;

const HIDE_CURSOR_CSS = `
@media (max-width: 809.98px) {
  [data-morph-cursor] { display: none !important; }
}
@media (pointer: fine) and (min-width: 810px) {
  html, body, html *, html *::before, html *::after {
    cursor: url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=") 0 0, none !important;
  }
  iframe, [data-cursor="native"], [data-cursor="native"] * {
    cursor: auto !important;
  }
  a, img {
    -webkit-user-drag: none;
    user-drag: none;
  }
}
`;

function subscribeCursorEligibility(callback: () => void) {
  const fineMq = window.matchMedia("(pointer: fine)");
  const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  fineMq.addEventListener("change", callback);
  motionMq.addEventListener("change", callback);
  return () => {
    fineMq.removeEventListener("change", callback);
    motionMq.removeEventListener("change", callback);
  };
}

function getCursorEligibilitySnapshot() {
  return (
    window.matchMedia("(pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getServerFalse() {
  return false;
}

function subscribeScaleFactor(callback: () => void) {
  window.addEventListener("resize", callback, { passive: true });
  return () => window.removeEventListener("resize", callback);
}

function getScaleFactorSnapshot() {
  return Math.max(1, document.documentElement.clientWidth / 1600);
}

function getScaleFactorServerSnapshot() {
  return 1;
}

function CursorArrow() {
  return (
    <svg
      width={ARROW_SIZE}
      height={ARROW_SIZE}
      viewBox="0 0 12 12"
      fill="none"
      style={{ display: "block" }}
    >
      <path
        d="M4 1V2H6.98C7.83 2 8.26 3.03 7.66 3.63L1 10.29L1.71 11L8.37 4.34C8.97 3.74 10 4.16 10 5.02V8H11V1H4Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CursorRollingText({ text, rolled }: { text: string; rolled: boolean }) {
  return (
    <span
      style={{
        display: "inline-block",
        position: "relative",
        overflow: "hidden",
        whiteSpace: "nowrap",
        verticalAlign: "top",
      }}
    >
      {Array.from(text).map((char, idx) => {
        const transition = rolled
          ? { duration: 0.7, ease: EASINGS.editorialOut, delay: idx * 0.01 }
          : { duration: 0 };

        return (
          <span
            key={`${char}-${idx}`}
            style={{
              display: "inline-block",
              position: "relative",
              whiteSpace: "pre",
            }}
          >
            <span style={{ visibility: "hidden" }}>{char}</span>
            <motion.span
              initial={false}
              animate={{ y: rolled ? "-100%" : "0%" }}
              transition={transition}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                whiteSpace: "pre",
              }}
            >
              {char}
            </motion.span>
            <motion.span
              initial={false}
              animate={{ y: rolled ? "0%" : "100%" }}
              transition={transition}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                whiteSpace: "pre",
              }}
            >
              {char}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

export function MorphCursor() {
  const pathname = usePathname();
  const isDisabledRoute = STUDIO_DISABLED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const eligible = useSyncExternalStore(
    subscribeCursorEligibility,
    getCursorEligibilitySnapshot,
    getServerFalse
  );

  const scaleFactor = useSyncExternalStore(
    subscribeScaleFactor,
    getScaleFactorSnapshot,
    getScaleFactorServerSnapshot
  );

  const enabled = eligible && !isDisabledRoute;

  const [cursorState, setCursorState] = useState<CursorState>("hidden");
  const [labelText, setLabelText] = useState("View Residence");
  const [pressed, setPressed] = useState(false);
  const [labelVisible, setLabelVisible] = useState(false);
  const [blendMode, setBlendMode] = useState<"difference" | "normal">(
    "difference"
  );
  const [pillSize, setPillSize] = useState({ w: 152, h: 32 });

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const springConfig = { stiffness: 1200, damping: 41.4, mass: 0.45 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);

  const stateRef = useRef<CursorState>("hidden");
  const labelRef = useRef("View Residence");
  const pointerRef = useRef({ x: -100, y: -100, seen: false });
  const lingerTimerRef = useRef<number | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const styleEl = document.createElement("style");
    styleEl.setAttribute("data-morph-cursor-style", "");
    styleEl.textContent = HIDE_CURSOR_CSS;
    document.head.appendChild(styleEl);

    const applyState = (nextState: CursorState) => {
      if (nextState === stateRef.current) return;
      stateRef.current = nextState;
      setCursorState(nextState);

      if (lingerTimerRef.current !== null) {
        window.clearTimeout(lingerTimerRef.current);
        lingerTimerRef.current = null;
      }

      if (nextState === "label") {
        setLabelVisible(true);
        setBlendMode("normal");
      } else {
        lingerTimerRef.current = window.setTimeout(() => {
          lingerTimerRef.current = null;
          setLabelVisible(false);
          setBlendMode("difference");
        }, 380);
      }
    };

    const classifyTarget = (target: Element | null) => {
      if (
        !target ||
        target.tagName === "IFRAME" ||
        target.closest?.('iframe, [data-cursor="native"]')
      ) {
        applyState("hidden");
        return;
      }

      let nextState: CursorState = "dot";
      let nextLabel = labelRef.current;

      const customLabelEl = target.closest?.("[data-cursor]");
      const attrVal = customLabelEl?.getAttribute("data-cursor");
      if (customLabelEl && attrVal && attrVal !== "native") {
        nextState = "label";
        nextLabel = attrVal;
      } else if (target.closest?.(LINK_SELECTOR)) {
        nextState = "link";
      }

      applyState(nextState);

      if (nextLabel !== labelRef.current) {
        labelRef.current = nextLabel;
        setLabelText(nextLabel);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!pointerRef.current.seen) {
        x.jump(e.clientX);
        y.jump(e.clientY);
        pointerRef.current.seen = true;
      }
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      classifyTarget(e.target as Element | null);
    };

    let rafId = 0;
    const onScroll = () => {
      if (!rafId && pointerRef.current.seen && stateRef.current !== "hidden") {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (stateRef.current !== "hidden") {
            classifyTarget(
              document.elementFromPoint(
                pointerRef.current.x,
                pointerRef.current.y
              )
            );
          }
        });
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) applyState("hidden");
    };

    const onWindowBlur = () => applyState("hidden");
    const onPointerDown = () => setPressed(true);
    const onPointerUp = () => setPressed(false);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, {
      passive: true,
      capture: true,
    });
    document.addEventListener("mouseout", onMouseOut);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    return () => {
      styleEl.remove();
      if (lingerTimerRef.current !== null) {
        window.clearTimeout(lingerTimerRef.current);
        lingerTimerRef.current = null;
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll, { capture: true });
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [enabled, rawX, rawY, x, y]);

  // Measure pill dimensions asynchronously via ResizeObserver (React 19 ESLint-clean)
  useEffect(() => {
    if (!enabled) return;
    const el = measureRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.ceil(entry.contentRect.width) + PAD_X * scaleFactor * 2;
      const nextH =
        Math.max(Math.ceil(entry.contentRect.height), ARROW_SIZE) +
        PAD_Y * scaleFactor * 2;
      setPillSize((prev) =>
        prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }
      );
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled, labelText, scaleFactor]);

  if (!enabled || typeof document === "undefined") return null;

  const geometryVariants = {
    hidden: { width: 12, height: 12, borderRadius: 6, opacity: 0, scale: 0.4 },
    dot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      opacity: 1,
      scale: pressed ? 0.7 : 1,
    },
    link: {
      width: 44,
      height: 44,
      borderRadius: 22,
      opacity: 1,
      scale: pressed ? 0.85 : 1,
    },
    label: {
      width: pillSize.w,
      height: pillSize.h,
      borderRadius: 2,
      opacity: 1,
      scale: pressed ? 0.95 : 1,
    },
  };

  const bgClass =
    cursorState === "label"
      ? "bg-cursor-pill border border-media-foreground/20"
      : cursorState === "link"
        ? "bg-cursor-link"
        : "bg-media-foreground";

  return createPortal(
    <motion.div
      aria-hidden="true"
      data-morph-cursor=""
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        x,
        y,
        zIndex: 2147483000,
        pointerEvents: "none",
        mixBlendMode: blendMode,
      }}
    >
      <motion.div
        initial={geometryVariants.hidden}
        animate={geometryVariants[cursorState]}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 30,
          mass: 0.9,
          opacity: { duration: 0.35, ease: EASINGS.editorialOut },
          delay: cursorState === "label" ? 0 : 0.06,
        }}
        className={`flex items-center justify-center overflow-hidden transition-colors duration-300 ${bgClass}`}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          x: "-50%",
          y: "-50%",
        }}
      >
        <span
          ref={measureRef}
          className="font-sans text-[14px] leading-[1.2em] tracking-[0.04em] text-cursor-pill-foreground"
          style={{
            display: "inline-flex",
            alignItems: "center",
            flexShrink: 0,
            position: "relative",
            whiteSpace: "nowrap",
            visibility: labelVisible ? "visible" : "hidden",
          }}
        >
          <CursorRollingText
            key={labelText}
            text={labelText.trim()}
            rolled={cursorState === "label"}
          />
          <span
            style={{
              display: "inline-flex",
              marginLeft: ARROW_GAP,
              alignItems: "center",
              height: "1.2em",
            }}
          >
            <span
              style={{
                display: "block",
                position: "relative",
                overflow: "hidden",
                width: ARROW_SIZE,
                height: ARROW_SIZE,
              }}
            >
              <motion.span
                initial={false}
                animate={
                  cursorState === "label" ? { x: 11, y: -11 } : { x: 0, y: 0 }
                }
                transition={
                  cursorState === "label"
                    ? { duration: 0.7, ease: EASINGS.editorialOut }
                    : { duration: 0 }
                }
                style={{ position: "absolute", left: 0, top: 0 }}
              >
                <CursorArrow />
              </motion.span>
              <motion.span
                initial={false}
                animate={
                  cursorState === "label" ? { x: 0, y: 0 } : { x: -11, y: 11 }
                }
                transition={
                  cursorState === "label"
                    ? { duration: 0.7, ease: EASINGS.editorialOut }
                    : { duration: 0 }
                }
                style={{ position: "absolute", left: 0, top: 0 }}
              >
                <CursorArrow />
              </motion.span>
            </span>
          </span>
        </span>
      </motion.div>
    </motion.div>,
    document.body
  );
}