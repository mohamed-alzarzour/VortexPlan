"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { RotateCcw } from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { assignPlanLanes } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";
import { VORTEX_DAY_PRESETS, type Plan } from "@/types/vortex";
import { Vortex2D } from "./Vortex2D";
import { VortexBlocks } from "./VortexBlocks";
import { PlanTooltip } from "./PlanTooltip";

const Vortex3D = dynamic(
  () => import("./Vortex3D").then((m) => m.Vortex3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
      </div>
    ),
  }
);

export function VortexView() {
  const {
    plans,
    settings,
    updateSettings,
    openCreateModal,
    openEditModal,
  } = useVortexStore();

  const t = TRANSLATIONS[settings.language];
  const locale = getLocaleCode(settings.language);

  const [now, setNow] = useState<Date>(() => new Date());
  const [scrubHours, setScrubHours] = useState(0);
  const [hoveredInfo, setHoveredInfo] = useState<{
    plan: Plan;
    hasOverlap: boolean;
  } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);

  const referenceTime = useMemo(
    () => new Date(now.getTime() + scrubHours * 3600_000),
    [now, scrubHours]
  );

  const laneMap = useMemo(() => assignPlanLanes(plans), [plans]);

  const handleTrackClick = (clickedTime: Date) => {
    const end = new Date(clickedTime.getTime() + 60 * 60_000);
    openCreateModal({ start: clickedTime, end });
  };

  const handleRangeSelect = (start: Date, end: Date) => {
    openCreateModal({ start, end });
  };

  const handlePlanHover = (plan: Plan | null, hasOverlap = false) => {
    setHoveredInfo(plan ? { plan, hasOverlap } : null);
  };

  const maxScrubHours = Math.min(72, settings.vortexDays * 12);
  const daySuffix =
    settings.language === "ar" ? "ي" : settings.language === "tr" ? "g" : "d";

  return (
    <div
      className="relative w-full h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)] overflow-hidden"
      onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}
    >
      {/* Ultra-Clean Top Floating Control Bar: Stacked cleanly on mobile (zero scrollbar!), single pill on desktop */}
      <div className="absolute top-2.5 sm:top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col sm:flex-row items-center gap-1.5 max-w-[94vw]">
        <div className="flex items-center gap-1 sm:gap-1.5 vp-glass rounded-full px-1.5 sm:px-2 py-1 sm:py-1.5">
          {/* 2D / 3D / Blocks Switch */}
          <div className="flex items-center gap-0.5">
            {(
              [
                ["2d", "2D"],
                ["3d", "3D"],
                ["blocks", t.vortex.modeBlocks],
              ] as const
            ).map(([mode, label]) => {
              const active = settings.vortexMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateSettings({ vortexMode: mode })}
                  className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "vp-btn-primary"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-block w-px h-4 bg-[var(--border-strong)] mx-1 shrink-0" />

          {/* Desktop Days Horizon inline inside the same pill */}
          <div className="hidden sm:flex items-center gap-0.5">
            {VORTEX_DAY_PRESETS.map((d) => {
              const active = settings.vortexDays === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    updateSettings({ vortexDays: d });
                    if (scrubHours > d * 12) setScrubHours(0);
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-[var(--text-primary)] text-[var(--bg-base)] font-semibold"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {d}
                  {daySuffix}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Days Horizon compact second row — all 6 options visible with zero horizontal clipping! */}
        <div className="flex sm:hidden items-center gap-0.5 vp-glass rounded-full px-1.5 py-0.5">
          {VORTEX_DAY_PRESETS.map((d) => {
            const active = settings.vortexDays === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  updateSettings({ vortexDays: d });
                  if (scrubHours > d * 12) setScrubHours(0);
                }}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-[var(--text-primary)] text-[var(--bg-base)] font-semibold"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {d}
                {daySuffix}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet Editorial Time Whisper on 2D/3D Vortex views */}
      {settings.vortexMode !== "blocks" && (
        <div className="hidden md:block absolute top-5 start-7 z-10 pointer-events-none">
          <div className="text-xl font-mono font-semibold tracking-tight text-[var(--text-primary)]">
            {referenceTime.toLocaleTimeString(locale, {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
          <div className="text-[11px] uppercase tracking-widest text-[var(--text-muted)] mt-0.5">
            {referenceTime.toLocaleDateString(locale, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </div>
        </div>
      )}

      {/* Main View: 2D Cyclone, 3D Helix Tornado, or Excalidraw-Style Time Program Blocks */}
      {settings.vortexMode === "2d" ? (
        <Vortex2D
          plans={plans}
          laneMap={laneMap}
          referenceTime={referenceTime}
          totalDays={settings.vortexDays}
          theme={settings.theme}
          palette={settings.palette}
          language={settings.language}
          onPlanHover={handlePlanHover}
          onPlanClick={openEditModal}
          onTrackClick={handleTrackClick}
        />
      ) : settings.vortexMode === "3d" ? (
        <Vortex3D
          plans={plans}
          laneMap={laneMap}
          referenceTime={referenceTime}
          totalDays={settings.vortexDays}
          theme={settings.theme}
          palette={settings.palette}
          language={settings.language}
          onPlanHover={handlePlanHover}
          onPlanClick={openEditModal}
        />
      ) : (
        <VortexBlocks
          plans={plans}
          laneMap={laneMap}
          referenceTime={referenceTime}
          totalDays={settings.vortexDays}
          theme={settings.theme}
          language={settings.language}
          onPlanHover={handlePlanHover}
          onPlanClick={openEditModal}
          onRangeSelect={handleRangeSelect}
        />
      )}

      {/* Whisper-quiet Bottom Time Peek Scrubber (lifted cleanly above mobile bottom dock) */}
      {settings.vortexMode !== "blocks" && (
        <div className="absolute bottom-[5.25rem] md:bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(86vw,340px)] vp-glass rounded-full px-4 py-2 flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={maxScrubHours}
            step={1}
            value={scrubHours}
            onChange={(e) => setScrubHours(Number(e.target.value))}
            aria-label={t.vortex.timeScrub}
            style={{ accentColor: "var(--accent)" }}
            className="flex-1 h-1 rounded-full cursor-pointer"
          />

          {scrubHours > 0 ? (
            <button
              type="button"
              onClick={() => setScrubHours(0)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full vp-btn-primary text-[11px] font-mono font-semibold shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>+{scrubHours}h</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-[var(--text-secondary)] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
              {t.vortex.liveNow}
            </span>
          )}
        </div>
      )}

      {/* Hover Tooltip */}
      <PlanTooltip
        plan={hoveredInfo?.plan ?? null}
        hasOverlap={hoveredInfo?.hasOverlap}
        position={mousePos}
        language={settings.language}
      />
    </div>
  );
}
