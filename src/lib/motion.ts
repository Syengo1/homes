export type CubicBezier = readonly [number, number, number, number];

export const EASINGS = {
  /** Stage 2 & Stage 3 FLIP wordmark glide + VideoGrow circular clip expansion */
  heroDramatic: [0.8, 0, 0, 1] as CubicBezier,
  /** Per-character PURITY/HOMES enter, RollingLabel, ActionButton arrows, Mobile overlay */
  editorialOut: [0.52, 0, 0, 1] as CubicBezier,
  /** Mirrored reverse easing for rolling menu labels out */
  editorialOutReverse: [1, 0, 0.48, 1] as CubicBezier,
  /** Navbar & Hero CTA subtle fade-up */
  softDecel: [0.12, 0.23, 0.5, 1] as CubicBezier,
  /** WordMaskReveal tagline */
  wordMaskOut: [0, 0.75, 0.25, 0.98] as CubicBezier,
  /** VideoGrow opacity fade */
  videoFade: [0.45, 0, 0.55, 1] as CubicBezier,
  /** Logo & theme crossfades */
  smoothInOut: [0.44, 0, 0.56, 1] as CubicBezier,
  /** Background surface transitions */
  colorShift: [0.33, 0, 0.67, 1] as CubicBezier,
} as const;

export const HERO_TIMING = {
  desktop: {
    firstWordStartDelay: 0.35,
    secondWordStartDelay: 0.55,
    charStagger: 0.03,
    charDuration: 1.0,
    charFromY: 90,
    /** Stage 1 -> Stage 2 (horizontal split) */
    stage2AtMs: 1450,
    /** Stage 2 -> Stage 3 (corner dock), overlaps Stage 2 tween by 200ms */
    stage3DeltaMs: 1350,
    layoutDuration: 1.55,
    videoRevealDelay: 2.75,
    videoRevealDuration: 1.55,
    videoFadeDuration: 1.7,
    videoPlayEarly: 0.5,
    taglineDelayAfterStage3: 1.1,
    ctaDelayAfterStage3: 1.3,
    navPillDelay: 3.7,
    navCtaDelay: 3.85,
  },
  mobile: {
    firstWordStartDelay: 0.35,
    secondWordStartDelay: 0.55,
    charStagger: 0.03,
    charDuration: 1.0,
    charFromY: 40,
    /** Stage 1 -> Stage 2 */
    stage2AtMs: 1750,
    /** Stage 2 -> Stage 3 */
    stage3DeltaMs: 1350,
    layoutDuration: 1.55,
    videoRevealDelay: 3.1,
    videoRevealDuration: 1.55,
    videoFadeDuration: 1.7,
    videoPlayEarly: 0.5,
    taglineDelayAfterStage3: 1.1,
    ctaDelayAfterStage3: 1.3,
    navPillDelay: 3.7,
    navCtaDelay: 3.85,
  },
} as const;

export const LENIS_DURATION = 1.5;