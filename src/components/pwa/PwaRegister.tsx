"use client";

import { useEffect } from "react";

/**
 * Silently registers the lightweight PWA Service Worker for native phone installability.
 * Renders zero UI so there is never a double splash screen.
 */
export function PwaRegister() {
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      window.location.protocol === "https:"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return null;
}
