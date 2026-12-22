"use client";

import React from "react";

interface EnsoLogoProps {
  size?: number;
  className?: string;
}

/**
 * Enso Horizon Spiral — official VortexPlan brand mark.
 * Smooth tapered continuous spiral ending in a serene center, anchored by
 * a standalone NOW accent dot that adapts live to the active visual theme.
 */
export function EnsoLogo({ size = 30, className = "" }: EnsoLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Outer confident Enso stroke tapering smoothly inward */}
      <path
        d="M 30.5 12.5 C 16.2 13.2 9.4 24.4 10.6 36.8 C 11.9 49.4 23.2 55.6 35.6 54.1 C 46.8 52.8 53.6 43.4 52.2 32.6 C 51.0 23.4 43.2 18.6 34.4 19.8"
        stroke="currentColor"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M 34.4 19.8 C 26.2 20.9 21.4 27.6 22.5 35.1 C 23.5 41.5 29.2 45.2 35.2 44.1 C 40.2 43.2 43.0 38.8 41.9 34.1"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M 41.9 34.1 C 40.9 30.0 37.1 28.0 33.4 29.0 C 30.4 29.8 29.1 32.5 30.1 35.1 C 30.8 36.8 32.6 37.5 34.2 36.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Standalone NOW accent beacon dot */}
      <circle cx="40.5" cy="13.2" r="4.1" fill="var(--accent)" />
    </svg>
  );
}
