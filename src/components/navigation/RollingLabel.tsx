"use client";

import { motion, useReducedMotion } from "motion/react";
import { EASINGS } from "@/lib/motion";

export interface RollingLabelProps {
  text: string;
  /** Optional alternate label to swap to when rolled (e.g. Menu -> Close) */
  rolledText?: string;
  rolled?: boolean;
  /** Controls visibility for mobile menu roll-in / roll-out */
  show?: boolean;
  rollInDelay?: number;
  rollOutDelay?: number;
  duration?: number;
  stagger?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function RollingLabel({
  text,
  rolledText,
  rolled = false,
  show = true,
  rollInDelay = 0,
  rollOutDelay = 0,
  duration = 0.7,
  stagger = 0.01,
  className = "",
  style,
}: RollingLabelProps) {
  const reducedMotion = useReducedMotion();

  // Instant accessible render when user prefers reduced motion
  if (reducedMotion) {
    const activeLabel =
      rolledText && rolledText.trim() !== "" && rolled ? rolledText : text;
    return (
      <span
        data-rolling-label=""
        className={className}
        style={{
          display: "inline-block",
          whiteSpace: "nowrap",
          userSelect: "none",
          verticalAlign: "top",
          opacity: show ? 1 : 0,
          ...style,
        }}
      >
        {activeLabel}
      </span>
    );
  }

  // Word-swap mode (e.g. "Menu" <-> "Close")
  if (rolledText && rolledText.trim() !== "" && rolledText !== text) {
    const renderWord = (
      word: string,
      active: boolean,
      exitDir: "up" | "down"
    ) =>
      Array.from(word).map((char, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={false}
          animate={{ y: active ? "0%" : exitDir === "up" ? "-100%" : "100%" }}
          transition={{
            duration,
            ease: EASINGS.editorialOut,
            delay: idx * stagger,
          }}
          style={{ display: "inline-block", whiteSpace: "pre" }}
        >
          {char}
        </motion.span>
      ));

    return (
      <span
        data-rolling-label=""
        className={className}
        style={{
          position: "relative",
          display: "inline-grid",
          justifyItems: "center",
          overflow: "hidden",
          whiteSpace: "nowrap",
          margin: 0,
          userSelect: "none",
          verticalAlign: "top",
          ...style,
        }}
      >
        <span className="sr-only">{rolled ? rolledText : text}</span>
        <span
          aria-hidden="true"
          style={{ gridArea: "1 / 1", whiteSpace: "pre" }}
        >
          {renderWord(text, !rolled, "up")}
        </span>
        <span
          aria-hidden="true"
          style={{ gridArea: "1 / 1", whiteSpace: "pre" }}
        >
          {renderWord(rolledText, rolled, "down")}
        </span>
      </span>
    );
  }

  // Standard 2-layer staggered vertical roll
  const chars = Array.from(text);

  return (
    <span
      data-rolling-label=""
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        overflow: "hidden",
        whiteSpace: "nowrap",
        width: "max-content",
        margin: 0,
        userSelect: "none",
        verticalAlign: "top",
        ...style,
      }}
    >
      <span className="sr-only">{text}</span>
      {chars.map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          aria-hidden="true"
          style={{
            display: "inline-block",
            position: "relative",
            whiteSpace: "pre",
          }}
        >
          <span style={{ visibility: "hidden" }}>{char}</span>
          <motion.span
            initial={show ? false : { y: "100%" }}
            animate={{ y: show ? (rolled ? "-100%" : "0%") : "100%" }}
            transition={
              show
                ? {
                    duration,
                    ease: EASINGS.editorialOut,
                    delay:
                      (rollInDelay > 0 && !rolled ? rollInDelay : 0) +
                      idx * stagger,
                  }
                : {
                    duration,
                    ease: EASINGS.editorialOutReverse,
                    delay: rollOutDelay + (chars.length - 1 - idx) * stagger,
                  }
            }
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
            animate={{ y: rolled && show ? "0%" : "100%" }}
            transition={{
              duration,
              ease: EASINGS.editorialOut,
              delay: idx * stagger,
            }}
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
      ))}
    </span>
  );
}