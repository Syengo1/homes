"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASINGS, HERO_TIMING } from "@/lib/motion";
import { ActionButton } from "@/components/navigation/ActionButton";
import { WordMaskReveal } from "./WordMaskReveal";

type IntroStage = 1 | 2 | 3;

interface HeroWordmarkStageProps {
  isMobile: boolean;
}

function CharacterWord({
  word,
  startDelay,
  charStagger,
  duration,
  fromY,
  align = "start",
}: {
  word: string;
  startDelay: number;
  charStagger: number;
  duration: number;
  fromY: number;
  align?: "start" | "end";
}) {
  const reducedMotion = useReducedMotion();

  return (
    <p dir="auto" className="ph-hero-word m-0" style={{ textAlign: align }}>
      <span style={{ whiteSpace: "nowrap" }}>
        {Array.from(word).map((char, idx) => (
          <motion.span
            key={`${word}-${idx}`}
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0.001,
                    filter: "blur(1px)",
                    y: fromY,
                    skewY: 2,
                  }
            }
            animate={{
              opacity: 1,
              filter: "blur(0px)",
              y: 0,
              skewY: 0,
            }}
            transition={{
              type: "tween",
              duration,
              delay: startDelay + idx * charStagger,
              ease: EASINGS.editorialOut,
            }}
            style={{ display: "inline-block" }}
          >
            {char}
          </motion.span>
        ))}
      </span>
    </p>
  );
}

export function HeroWordmarkStage({ isMobile }: HeroWordmarkStageProps) {
  const reducedMotion = useReducedMotion();
  const [timedStage, setTimedStage] = useState<IntroStage>(1);

  const stage: IntroStage = reducedMotion ? 3 : timedStage;
  const timing = isMobile ? HERO_TIMING.mobile : HERO_TIMING.desktop;

  useEffect(() => {
    if (reducedMotion) return;

    let t3: number | undefined;

    const t2 = window.setTimeout(() => {
      setTimedStage(2);
      t3 = window.setTimeout(() => {
        setTimedStage(3);
      }, timing.stage3DeltaMs);
    }, timing.stage2AtMs);

    return () => {
      window.clearTimeout(t2);
      if (t3 !== undefined) window.clearTimeout(t3);
    };
  }, [reducedMotion, timing.stage2AtMs, timing.stage3DeltaMs]);

  const layoutTransition = {
    layout: {
      type: "tween" as const,
      duration: timing.layoutDuration,
      ease: EASINGS.heroDramatic,
    },
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-clip">
      <div
        className={`relative flex w-full flex-1 flex-row items-center overflow-visible ${
          stage === 3 ? "ph-hero-stage-pad-final" : "ph-hero-stage-pad"
        } ${
          stage === 1
            ? "ph-hero-gap-initial justify-center"
            : "justify-between"
        }`}
      >
        {/* PURITY: Centered -> Left edge -> Top-left corner */}
        <motion.div
          layout="position"
          transition={layoutTransition}
          className={stage === 3 ? "ph-word-top-left" : "relative flex-none"}
        >
          <CharacterWord
            word="PURITY"
            startDelay={timing.firstWordStartDelay}
            charStagger={timing.charStagger}
            duration={timing.charDuration}
            fromY={timing.charFromY}
            align="start"
          />
        </motion.div>

        {/* HOMES: Centered -> Right edge -> Bottom-right corner */}
        <motion.div
          layout="position"
          transition={layoutTransition}
          className={
            stage === 3 ? "ph-word-bottom-right" : "relative flex-none"
          }
        >
          <CharacterWord
            word="HOMES"
            startDelay={timing.secondWordStartDelay}
            charStagger={timing.charStagger}
            duration={timing.charDuration}
            fromY={timing.charFromY}
            align="end"
          />
        </motion.div>

        {/* Tagline & Primary CTAs (mounts on Stage 3) */}
        {stage === 3 && (
          <div className="ph-hero-tagline flex flex-col items-start justify-center overflow-visible">
            <WordMaskReveal
              text="Luxury Residences, Investment Estates & Private Video Tours"
              as="p"
              delay={reducedMotion ? 0 : timing.taglineDelayAfterStage3}
              duration={1.0}
              stagger={0.02}
              fromY={90}
              rotateFrom={6}
              wordMaskPadding={4}
              className="font-sans text-media-foreground"
              style={{
                fontSize: "var(--ph-p1-size)",
                lineHeight: "var(--ph-p1-lh)",
                letterSpacing: "var(--ph-p1-ls)",
                fontWeight: 400,
              }}
            />

            <motion.div
              initial={reducedMotion ? false : { opacity: 0.001, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "tween",
                delay: reducedMotion ? 0 : timing.ctaDelayAfterStage3,
                duration: 1.0,
                ease: EASINGS.softDecel,
              }}
              className="flex flex-wrap items-center gap-3"
            >
              <ActionButton
                text={isMobile ? "Residences" : "Explore Residences"}
                href="/listings"
                variant="on-media"
              />
              <ActionButton
                text="Video Tours"
                href="/tours"
                variant="on-media"
                className="border border-media-foreground/30 bg-media-stage/55 text-media-foreground backdrop-blur-md"
              />
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}