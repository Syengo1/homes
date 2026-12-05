// src/components/navigation/BrandLogo.tsx
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  className?: string;
  compact?: boolean;
  surface?: "glass" | "glass-media" | "plain";
}

export function BrandLogo({
  className,
  compact = false,
  surface = "glass",
}: BrandLogoProps) {
  const surfaceClass =
    surface === "glass-media"
      ? "rounded-sm border border-media-foreground/20 bg-media-stage/55 px-3 py-1.5 backdrop-blur-md shadow-xs"
      : surface === "glass"
        ? "rounded-sm border border-border/80 bg-nav-glass px-3 py-1.5 backdrop-blur-md shadow-xs transition-colors duration-500 [.text-media-foreground_&]:border-media-foreground/20 [.text-media-foreground_&]:bg-media-stage/55"
        : "";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-3",
        compact && surface !== "plain" && "gap-2 px-2.5 py-1.5",
        surfaceClass,
        className
      )}
    >
      {/* Architectural double-gable roofline & four-pane window mark echoing the Purity Homes crest */}
      <svg
        width={compact ? 24 : 28}
        height={compact ? 20 : 24}
        viewBox="0 0 36 30"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M2 15.5L18 3L34 15.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
        <path
          d="M6.5 16L18 7L29.5 16"
          stroke="currentColor"
          strokeWidth="0.9"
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
          strokeWidth="1"
          opacity="0.55"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display tracking-[0.16em] uppercase",
            compact ? "text-base" : "text-lg sm:text-xl"
          )}
        >
          Purity Homes
        </span>
        {!compact && (
          <span className="mt-1 flex items-center gap-1.5 font-sans text-[8px] tracking-[0.3em] uppercase opacity-75">
            <span className="h-px w-3 bg-current opacity-50" />
            Luxury Living
            <span className="h-px w-3 bg-current opacity-50" />
          </span>
        )}
      </span>
    </span>
  );
}