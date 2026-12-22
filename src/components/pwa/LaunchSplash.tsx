"use client";

import React, { useEffect, useState } from "react";
import { EnsoLogo } from "@/components/brand/EnsoLogo";

const SPLASH_SESSION_KEY = "vortexplan_launch_splash_seen_v1";

/**
 * Native-feel PWA Launch Splash & Service Worker Registrar.
 * Displays an animated Enso Horizon Spiral starting frame once per app launch,
 * and registers /sw.js so Android/iOS users can install VortexPlan cleanly.
 */
export function LaunchSplash() {
  const [phase, setPhase] = useState<"visible" | "fading" | "gone">("visible");

  useEffect(() => {
    // Register lightweight PWA Service Worker for native install support
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      window.location.protocol === "https:"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Only play the starting frame once per fresh app session (or always on standalone cold start)
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(SPLASH_SESSION_KEY) === "1";
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
    } catch {
      alreadySeen = false;
    }

    const fadeDelay = alreadySeen ? 0 : 760;
    const removeDelay = alreadySeen ? 160 : 1120;

    const fadeTimer = setTimeout(() => setPhase("fading"), fadeDelay);
    const removeTimer = setTimeout(() => setPhase("gone"), removeDelay);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-base)] transition-all duration-350 ease-out ${
        phase === "fading"
          ? "opacity-0 scale-[1.03] pointer-events-none"
          : "opacity-100 scale-100"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 46%, var(--bg-radial-inner) 0%, var(--bg-radial-outer) 78%)",
      }}
    >
      {/* Subtle orbital halo rings */}
      <div className="relative flex items-center justify-center">
        <div
          className="absolute w-48 h-48 rounded-full blur-3xl opacity-25 vp-splash-glow"
          style={{ background: "var(--accent)" }}
        />
        <div className="absolute w-40 h-40 rounded-full border border-[var(--border)] opacity-60 animate-[spin_18s_linear_infinite]" />
        <div className="absolute w-28 h-28 rounded-full border border-dashed border-[var(--accent)]/40 animate-[spin_12s_linear_infinite_reverse]" />

        <div className="relative w-20 h-20 rounded-[22px] vp-glass-strong flex items-center justify-center shadow-2xl vp-splash-logo">
          <EnsoLogo size={54} />
        </div>
      </div>

      {/* Crisp Brand Wordmark + Animated Progress Line */}
      <div className="mt-7 flex flex-col items-center gap-3 vp-splash-text">
        <span className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          VortexPlan
        </span>
        <div className="w-28 h-[2px] rounded-full bg-[var(--border)] overflow-hidden">
          <div
            className="h-full rounded-full vp-splash-bar"
            style={{ background: "var(--accent)" }}
          />
        </div>
      </div>
    </div>
  );
}
