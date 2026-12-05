"use client";

import { useEffect } from "react";

/**
 * Tracks documentElement.clientWidth (excluding scrollbars) in `--ph-page-w`
 * so fluid editorial display type (`PURITY` / `HOMES`, `--ph-p1-size`, and fluid gutters)
 * scales cleanly without horizontal overflow or layout jitter.
 */
export function ViewportScaleProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const updateWidth = () => {
      root.style.setProperty("--ph-page-w", `${root.clientWidth}px`);
    };

    updateWidth();
    window.addEventListener("resize", updateWidth, { passive: true });
    const observer = new ResizeObserver(updateWidth);
    observer.observe(root);

    return () => {
      window.removeEventListener("resize", updateWidth);
      observer.disconnect();
    };
  }, []);

  return <>{children}</>;
}