"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "@/components/ui/sonner";
import { ViewportScaleProvider } from "@/components/providers/ViewportScaleProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { MorphCursor } from "@/components/cursor/MorphCursor";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <NuqsAdapter>
        <MotionConfig reducedMotion="user">
          <ViewportScaleProvider>
            <SmoothScrollProvider>
              {children}
              <MorphCursor />
              <Toaster position="bottom-right" />
            </SmoothScrollProvider>
          </ViewportScaleProvider>
        </MotionConfig>
      </NuqsAdapter>
    </ThemeProvider>
  );
}