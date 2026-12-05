"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { EASINGS } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { RollingLabel } from "./RollingLabel";

export interface ActionButtonProps {
  text: string;
  href?: string;
  variant?: "on-media" | "primary";
  className?: string;
  onClick?: () => void;
}

function DiagonalArrow() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      <path
        d="M 3 0 L 3 1 L 5.98 1 C 6.83 1 7.26 2.03 6.66 2.63 L 0 9.29 L 0.71 10 L 7.37 3.34 C 7.97 2.74 9 3.16 9 4.02 L 9 7 L 10 7 L 10 0 Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ActionButton({
  text,
  href = "/listings",
  variant = "on-media",
  className,
  onClick,
}: ActionButtonProps) {
  const [hovered, setHovered] = useState(false);

  const toneClass =
    variant === "on-media"
      ? "bg-media-foreground text-media-stage"
      : "bg-primary text-primary-foreground";

  const arrowTransition = {
    duration: 0.7,
    ease: EASINGS.editorialOut,
  };

  return (
    <Link
      href={href}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={cn(
        "inline-flex h-fit w-fit items-center justify-center gap-2 rounded-sm px-3.5 py-2 no-underline transition-colors duration-500",
        toneClass,
        className
      )}
    >
      <RollingLabel
        text={text}
        rolled={hovered}
        className="font-sans text-[12px] font-medium tracking-[0.14em] uppercase sm:text-[13px]"
        style={{ lineHeight: "1.2em" }}
      />
      <span
        aria-hidden="true"
        className="relative flex-none overflow-hidden"
        style={{ width: 11, height: 11 }}
      >
        {/* Incoming arrow (starts bottom-left, glides in on hover) */}
        <motion.span
          initial={false}
          animate={hovered ? { top: 0.5, left: 0.5 } : { top: 11, left: -10 }}
          transition={arrowTransition}
          style={{ position: "absolute", width: 10, height: 10 }}
        >
          <DiagonalArrow />
        </motion.span>
        {/* Resting arrow (exits top-right on hover) */}
        <motion.span
          initial={false}
          animate={hovered ? { top: -10, left: 11 } : { top: 0.5, left: 0.5 }}
          transition={arrowTransition}
          style={{ position: "absolute", width: 10, height: 10 }}
        >
          <DiagonalArrow />
        </motion.span>
      </span>
    </Link>
  );
}