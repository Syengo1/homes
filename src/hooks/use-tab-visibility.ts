// src/hooks/use-tab-visibility.ts
"use client";

import { useSyncExternalStore } from "react";

function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  window.addEventListener("pageshow", callback);
  window.addEventListener("pagehide", callback);

  return () => {
    document.removeEventListener("visibilitychange", callback);
    window.removeEventListener("pageshow", callback);
    window.removeEventListener("pagehide", callback);
  };
}

function getVisibilitySnapshot(): boolean {
  return document.visibilityState === "visible";
}

function getServerSnapshot(): boolean {
  // Stay paused during SSR until client hydration confirms an active visible tab
  return false;
}

export function useTabVisible(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    getVisibilitySnapshot,
    getServerSnapshot
  );
}