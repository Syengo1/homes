"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { EASINGS } from "@/lib/motion";

export interface WordMaskRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  delay?: number;
  duration?: number;
  stagger?: number;
  fromY?: number;
  rotateFrom?: number;
  wordMaskPadding?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function WordMaskReveal({
  text,
  as = "p",
  delay = 1.2,
  duration = 1.0,
  stagger = 0.02,
  fromY = 100,
  rotateFrom = 8,
  wordMaskPadding = 4,
  className = "",
  style,
}: WordMaskRevealProps) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const inView = useInView(ref, { amount: 0, once: true });
  const reducedMotion = useReducedMotion();

  const words = text.trim().split(/\s+/g).filter(Boolean);
  const Tag = as;

  return (
    <Tag
      ref={ref as React.RefObject<HTMLParagraphElement>}
      className={className}
      style={{
        margin: 0,
        padding: 0,
        display: "flex",
        flexWrap: "wrap",
        columnGap: "0.28em",
        justifyContent: "flex-start",
        width: "100%",
        ...style,
      }}
    >
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          style={{
            display: "inline-flex",
            overflow: "hidden",
            paddingLeft: "0.06em",
            paddingRight: "0.06em",
            marginLeft: "-0.06em",
            marginRight: "-0.06em",
            paddingBottom: wordMaskPadding,
            marginBottom: -wordMaskPadding,
          }}
        >
          <motion.span
            initial={
              reducedMotion
                ? false
                : { y: fromY, rotate: rotateFrom, opacity: 1 }
            }
            animate={
              inView
                ? { y: 0, rotate: 0, opacity: 1 }
                : { y: fromY, rotate: rotateFrom, opacity: 1 }
            }
            transition={{
              type: "tween",
              duration,
              delay: delay + index * stagger,
              ease: EASINGS.wordMaskOut,
            }}
            style={{
              display: "inline-block",
              transformOrigin: "50% 100%",
              ...(reducedMotion ? {} : { willChange: "transform" }),
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}