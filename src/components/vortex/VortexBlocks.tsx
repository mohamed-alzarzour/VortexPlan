"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bell, Check, Layers } from "lucide-react";
import { isPlanReminder, type Language, type Plan, type ThemeMode } from "@/types/vortex";
import type { PlanLaneInfo } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";

interface VortexBlocksProps {
  plans: Plan[];
  laneMap: Map<string, PlanLaneInfo>;
  referenceTime: Date;
  totalDays: number;
  theme: ThemeMode;
  language: Language;
  onPlanHover: (plan: Plan | null, hasOverlap?: boolean) => void;
  onPlanClick: (plan: Plan) => void;
  onRangeSelect: (start: Date, end: Date) => void;
}

const HALF_HOURS_PER_ROW = 24; // 12 hours × 2 (30-min cells)
const HALF_DAY_MS = 12 * 60 * 60 * 1000;
const SLOT_MS = 30 * 60 * 1000;
const CHECKED_STORAGE_KEY = "vortexplan_halfday_checks_v1";

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function readHalfDayChecks(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CHECKED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

interface RowSegment {
  plan: Plan;
  leftPct: number;
  widthPct: number;
  lane: number;
  laneCount: number;
  hasOverlap: boolean;
}

/**
 * Global continuous timeline drag state (in epoch milliseconds) so users can drag
 * effortlessly from AM -> PM, across midnight (e.g. 22:00 -> 07:00 next day), or across multiple days!
 */
interface ContinuousDragSelection {
  anchorSlotMs: number;
  currentSlotMs: number;
}

const AM_LABELS = [
  "00:00",
  "01:00",
  "02:00",
  "03:00",
  "04:00",
  "05:00",
  "06:00",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
];

const PM_LABELS = [
  "12:00",
  "01:00",
  "02:00",
  "03:00",
  "04:00",
  "05:00",
  "06:00",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "00:00",
];

export function VortexBlocks({
  plans,
  laneMap,
  referenceTime,
  totalDays,
  language,
  onPlanHover,
  onPlanClick,
  onRangeSelect,
}: VortexBlocksProps) {
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);

  const [halfDayChecks, setHalfDayChecks] = useState<Record<string, boolean>>(
    () => readHalfDayChecks()
  );
  const [drag, setDrag] = useState<ContinuousDragSelection | null>(null);

  const dragMinMs = drag ? Math.min(drag.anchorSlotMs, drag.currentSlotMs) : null;
  const dragMaxMs = drag ? Math.max(drag.anchorSlotMs, drag.currentSlotMs) : null;
  const dragEndExclusiveMs = dragMaxMs !== null ? dragMaxMs + SLOT_MS : null;

  // Complete selection cleanly on pointerup anywhere on screen
  useEffect(() => {
    if (!drag) return;
    const handlePointerUp = () => {
      const startMs = Math.min(drag.anchorSlotMs, drag.currentSlotMs);
      const endMs = Math.max(drag.anchorSlotMs, drag.currentSlotMs) + SLOT_MS;
      setDrag(null);
      onRangeSelect(new Date(startMs), new Date(endMs));
    };

    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, [drag, onRangeSelect]);

  const toggleHalfDayCheck = (checkKey: string) => {
    setHalfDayChecks((prev) => {
      const next = { ...prev, [checkKey]: !prev[checkKey] };
      try {
        window.localStorage.setItem(CHECKED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  // Consecutive days starting from referenceTime's local midnight
  const days = useMemo(() => {
    const startMidnight = new Date(
      referenceTime.getFullYear(),
      referenceTime.getMonth(),
      referenceTime.getDate(),
      0,
      0,
      0,
      0
    );
    const todayKey = dateKey(new Date());

    return Array.from({ length: Math.min(30, Math.max(1, totalDays)) }, (_, idx) => {
      const d = new Date(
        startMidnight.getFullYear(),
        startMidnight.getMonth(),
        startMidnight.getDate() + idx,
        0,
        0,
        0,
        0
      );
      const dayStartMs = d.getTime();
      const key = dateKey(d);
      return {
        index: idx,
        date: d,
        dayStartMs,
        key,
        isToday: key === todayKey,
        dayNum: d.getDate(),
        weekdayLabel: d.toLocaleDateString(locale, { weekday: "short" }),
        monthLabel: d.toLocaleDateString(locale, { month: "short" }),
      };
    });
  }, [referenceTime, totalDays, locale]);

  const getSegmentsForHalf = (
    dayStartMs: number,
    half: "AM" | "PM"
  ): RowSegment[] => {
    const rowStart = dayStartMs + (half === "PM" ? HALF_DAY_MS : 0);
    const rowEnd = rowStart + HALF_DAY_MS;

    const segments: RowSegment[] = [];
    for (const plan of plans) {
      if (isPlanReminder(plan) || !plan.startTime || !plan.endTime) continue;
      const pStart = new Date(plan.startTime).getTime();
      const pEnd = new Date(plan.endTime).getTime();
      if (pEnd <= rowStart || pStart >= rowEnd) continue;

      const clampedStart = Math.max(rowStart, pStart);
      const clampedEnd = Math.min(rowEnd, pEnd);
      const leftPct = ((clampedStart - rowStart) / HALF_DAY_MS) * 100;
      const widthPct = ((clampedEnd - clampedStart) / HALF_DAY_MS) * 100;

      const laneInfo = laneMap.get(plan.id) ?? {
        lane: 0,
        laneCount: 1,
        hasOverlap: false,
      };

      segments.push({
        plan,
        leftPct,
        widthPct,
        lane: laneInfo.lane,
        laneCount: Math.min(3, laneInfo.laneCount),
        hasOverlap: laneInfo.hasOverlap,
      });
    }

    return segments;
  };

  const getRemindersForHalf = (
    dayStartMs: number,
    half: "AM" | "PM"
  ): { plan: Plan; leftPct: number }[] => {
    const rowStart = dayStartMs + (half === "PM" ? HALF_DAY_MS : 0);
    const rowEnd = rowStart + HALF_DAY_MS;
    const list: { plan: Plan; leftPct: number }[] = [];
    for (const plan of plans) {
      if (!isPlanReminder(plan) || !plan.startTime) continue;
      const pStart = new Date(plan.startTime).getTime();
      if (pStart < rowStart || pStart >= rowEnd) continue;
      list.push({
        plan,
        leftPct: ((pStart - rowStart) / HALF_DAY_MS) * 100,
      });
    }
    return list;
  };

  const activeColorLegend = useMemo(() => {
    const map = new Map<string, { color: string; title: string; count: number }>();
    for (const p of plans) {
      if (!p.startTime || !p.endTime) continue;
      const existing = map.get(p.color);
      if (existing) {
        existing.count++;
      } else {
        map.set(p.color, {
          color: p.color,
          title: t.categories[p.category],
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [plans, t.categories]);

  const nowMs = referenceTime.getTime();

  const formatDragSummary = () => {
    if (dragMinMs === null || dragEndExclusiveMs === null) return "";
    const s = new Date(dragMinMs);
    const e = new Date(dragEndExclusiveMs);
    const hrs = (dragEndExclusiveMs - dragMinMs) / 3600_000;
    const fmt = (d: Date) =>
      d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
    return `${fmt(s)} → ${fmt(e)} · ${hrs % 1 === 0 ? hrs.toFixed(0) : hrs.toFixed(1)}h`;
  };

  const renderHalfRow = (day: (typeof days)[number], half: "AM" | "PM") => {
    const rowStart = day.dayStartMs + (half === "PM" ? HALF_DAY_MS : 0);
    const rowEnd = rowStart + HALF_DAY_MS;
    const labels = half === "AM" ? AM_LABELS : PM_LABELS;
    const segments = getSegmentsForHalf(day.dayStartMs, half);
    const reminders = getRemindersForHalf(day.dayStartMs, half);
    const checkKey = `${day.key}-${half}`;
    const isChecked = Boolean(halfDayChecks[checkKey]);

    const showNowLine = nowMs >= rowStart && nowMs <= rowEnd;
    const nowPct = showNowLine ? ((nowMs - rowStart) / HALF_DAY_MS) * 100 : 0;

    // Continuous drag highlight slice intersecting THIS row (works across AM->PM & cross-day!)
    const rowDragIntersects =
      dragMinMs !== null &&
      dragEndExclusiveMs !== null &&
      dragEndExclusiveMs > rowStart &&
      dragMinMs < rowEnd;

    const rowDragLeftPct = rowDragIntersects
      ? ((Math.max(rowStart, dragMinMs!) - rowStart) / HALF_DAY_MS) * 100
      : 0;
    const rowDragWidthPct = rowDragIntersects
      ? ((Math.min(rowEnd, dragEndExclusiveMs!) - Math.max(rowStart, dragMinMs!)) /
          HALF_DAY_MS) *
        100
      : 0;

    // Show summary badge on the row containing the active cursor end of the drag
    const showSummaryOnThisRow =
      drag !== null &&
      drag.currentSlotMs >= rowStart &&
      drag.currentSlotMs < rowEnd;

    // Continuous pointer tracking across the entire bar (even when gliding over existing plans!)
    const updateDragFromBarPointer = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drag) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / rect.width));
      const slotIdx = Math.floor(ratio * HALF_HOURS_PER_ROW);
      const slotMs = rowStart + slotIdx * SLOT_MS;
      if (slotMs !== drag.currentSlotMs) {
        setDrag((prev) => (prev ? { ...prev, currentSlotMs: slotMs } : null));
      }
    };

    return (
      <div className="select-none" dir="ltr">
        {/* Hour ruler labels directly above ribbon */}
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 shrink-0" />
          <div className="relative flex-1 h-4">
            {labels.map((lbl, idx) => (
              <span
                key={`${half}-${idx}`}
                style={{ left: `${(idx / 12) * 100}%` }}
                className={`absolute top-0 text-[10px] font-mono text-[var(--text-muted)] whitespace-nowrap ${
                  idx === 0
                    ? "translate-x-0"
                    : idx === 12
                    ? "-translate-x-full"
                    : "-translate-x-1/2"
                }`}
              >
                {lbl}
              </span>
            ))}
          </div>
          <div className="w-8 shrink-0" />
        </div>

        {/* Main Row: AM/PM Label + 24 Half-Hour Cells + Right Checkbox Square */}
        <div className="flex items-center gap-3">
          <div className="w-8 shrink-0 text-right font-mono text-xs font-semibold tracking-wider text-[var(--text-secondary)]">
            {half}
          </div>

          {/* 24-Slot Continuous Interactive Ribbon */}
          <div
            onPointerMove={updateDragFromBarPointer}
            className="relative flex-1 h-10 sm:h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] overflow-hidden"
          >
            <div className="grid grid-cols-[repeat(24,minmax(0,1fr))] w-full h-full">
              {Array.from({ length: HALF_HOURS_PER_ROW }, (_, slotIdx) => {
                const slotMs = rowStart + slotIdx * SLOT_MS;
                const isHourBoundary = slotIdx > 0 && slotIdx % 2 === 0;
                const isHalfBoundary = slotIdx % 2 === 1;
                const isSelected =
                  dragMinMs !== null &&
                  dragMaxMs !== null &&
                  slotMs >= dragMinMs &&
                  slotMs <= dragMaxMs;

                return (
                  <div
                    key={slotIdx}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.preventDefault();
                      setDrag({
                        anchorSlotMs: slotMs,
                        currentSlotMs: slotMs,
                      });
                    }}
                    className={`h-full transition-colors cursor-crosshair ${
                      isHourBoundary
                        ? "border-l border-[var(--border-strong)]"
                        : isHalfBoundary
                        ? "border-l border-dashed border-[var(--border)]"
                        : ""
                    } ${
                      isSelected
                        ? "bg-[var(--accent)]/25"
                        : "hover:bg-[var(--surface-hover)]"
                    }`}
                  />
                );
              })}
            </div>

            {/* Colored Plan Blocks (pointer-events-none while actively dragging so drag passes effortlessly through overlaps!) */}
            {segments.map((seg) => {
              const isCompleted = seg.plan.status === "completed";
              const heightPct = 100 / seg.laneCount;
              const topPct = seg.lane * heightPct;

              return (
                <button
                  key={`${seg.plan.id}-${half}`}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => {
                    if (!drag) onPlanHover(seg.plan, seg.hasOverlap);
                  }}
                  onMouseLeave={() => onPlanHover(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlanClick(seg.plan);
                  }}
                  style={{
                    left: `${seg.leftPct}%`,
                    width: `${Math.max(1.2, seg.widthPct)}%`,
                    top: `${topPct}%`,
                    height: `${heightPct}%`,
                    backgroundColor: `${seg.plan.color}${isCompleted ? "55" : "CC"}`,
                    borderLeft: `3px solid ${seg.plan.color}`,
                  }}
                  className={`absolute z-10 px-1.5 flex items-center gap-1 overflow-hidden text-left transition-all hover:brightness-115 hover:z-20 cursor-pointer border-r border-black/25 ${
                    drag ? "pointer-events-none opacity-65" : ""
                  }`}
                >
                  {seg.hasOverlap && (
                    <Layers className="w-2.5 h-2.5 text-white shrink-0 drop-shadow" />
                  )}
                  <span
                    className={`text-[10.5px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] truncate leading-none ${
                      isCompleted ? "line-through opacity-75" : ""
                    }`}
                  >
                    {seg.plan.title}
                  </span>
                </button>
              );
            })}

            {/* Crisp Reminder Vertical Cut Pins on the Ribbon */}
            {reminders.map(({ plan, leftPct }) => {
              const isCompleted = plan.status === "completed";
              return (
                <button
                  key={`${plan.id}-${half}-rem`}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => {
                    if (!drag) onPlanHover(plan, false);
                  }}
                  onMouseLeave={() => onPlanHover(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlanClick(plan);
                  }}
                  style={{ left: `${leftPct}%` }}
                  className={`absolute top-0 bottom-0 z-20 -translate-x-1/2 px-1 flex flex-col items-center justify-between cursor-pointer group ${
                    drag ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  <span
                    className="w-4 h-4 -mt-0.5 rounded-full flex items-center justify-center shadow-md ring-2 ring-[var(--bg-base)] transition-transform group-hover:scale-115"
                    style={{
                      backgroundColor: plan.color,
                      opacity: isCompleted ? 0.5 : 1,
                    }}
                  >
                    <Bell className="w-2.5 h-2.5 text-slate-950" />
                  </span>
                  <span
                    className="w-[2.5px] flex-1 rounded-full"
                    style={{
                      backgroundColor: plan.color,
                      opacity: isCompleted ? 0.4 : 0.92,
                    }}
                  />
                </button>
              );
            })}

            {/* Live NOW Indicator Line */}
            {showNowLine && (
              <div
                style={{ left: `${nowPct}%` }}
                className="absolute top-0 bottom-0 z-30 w-[2px] bg-[var(--accent)] pointer-events-none shadow-[0_0_8px_var(--accent)]"
              >
                <span className="absolute -top-0.5 -left-[3px] w-2 h-2 rounded-full bg-[var(--accent)]" />
              </div>
            )}

            {/* Continuous Multi-Row Drag Highlight Overlay */}
            {rowDragIntersects && (
              <div
                style={{
                  left: `${rowDragLeftPct}%`,
                  width: `${rowDragWidthPct}%`,
                }}
                className="absolute inset-y-0 z-30 pointer-events-none border-y-2 border-[var(--accent)] bg-[var(--accent)]/22 flex items-center justify-center"
              >
                {showSummaryOnThisRow && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--surface-strong)] border border-[var(--accent)] text-[10px] font-mono font-bold text-[var(--text-primary)] whitespace-nowrap shadow-md">
                    {formatDragSummary()}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Half-Day Completion Checkbox */}
          <button
            type="button"
            onClick={() => toggleHalfDayCheck(checkKey)}
            aria-label={`${day.key} ${half}`}
            className={`w-8 h-8 shrink-0 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
              isChecked
                ? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--border-strong)] bg-transparent hover:border-[var(--accent)] text-transparent"
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.6]" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full overflow-y-auto pt-24 sm:pt-20 pb-28 md:pb-24 px-2.5 sm:px-6 lg:px-10">
      <div className="max-w-[1220px] mx-auto">
        <div className="vp-glass rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 lg:p-8 space-y-2">
          {/* Header Strip: Hint + Compact Single-Line Scrollable Color Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-1 border-b border-[var(--border)]">
            <span className="text-[11px] sm:text-xs text-[var(--text-muted)]">
              {t.vortex.blocksHint}
            </span>

            {activeColorLegend.length > 0 && (
              <div className="flex items-center gap-2.5 overflow-x-auto vp-no-scrollbar pb-0.5">
                {activeColorLegend.map((item) => (
                  <span
                    key={item.color}
                    className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] whitespace-nowrap shrink-0"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.title}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Continuous Flowing Days Stack */}
          <div className="space-y-1 overflow-x-auto pb-2">
            <div className="min-w-[680px] sm:min-w-[740px]">
              {days.map((day, idx) => {
                const isLastDay = idx === days.length - 1;
                const amEndMs = day.dayStartMs + HALF_DAY_MS;
                const pmEndMs = day.dayStartMs + HALF_DAY_MS * 2;

                // Illuminate connector arrows live when dragging across AM->PM or PM->Next Day AM!
                const bridgesAmToPm =
                  dragMinMs !== null &&
                  dragEndExclusiveMs !== null &&
                  dragMinMs < amEndMs &&
                  dragEndExclusiveMs > amEndMs;

                const bridgesPmToNextDay =
                  dragMinMs !== null &&
                  dragEndExclusiveMs !== null &&
                  dragMinMs < pmEndMs &&
                  dragEndExclusiveMs > pmEndMs;

                return (
                  <div key={day.key} className="relative">
                    {/* Day Number & Date Header */}
                    <div className="flex items-baseline gap-2.5 ps-11 mb-1">
                      <span
                        className={`text-xl font-mono font-bold tracking-tight ${
                          day.isToday
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {day.dayNum}
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                        {day.weekdayLabel} · {day.monthLabel}
                      </span>
                      {day.isToday && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[var(--accent-soft)] text-[var(--accent)]">
                          {t.vortex.today}
                        </span>
                      )}
                    </div>

                    {/* Row 1: AM (00:00 -> 12:00) */}
                    {renderHalfRow(day, "AM")}

                    {/* Flow Connector Arrow: End of AM (12:00) -> Start of PM (12:00) */}
                    <div className="relative h-5 mx-11" dir="ltr" aria-hidden="true">
                      <svg
                        viewBox="0 0 1000 26"
                        preserveAspectRatio="none"
                        className="w-full h-full overflow-visible"
                      >
                        <path
                          d="M 1000 0 L 1008 0 Q 1014 0 1014 6 L 1014 8 Q 1014 13 1008 13 L 24 13 Q 16 13 16 19 L 16 24"
                          fill="none"
                          stroke={bridgesAmToPm ? "var(--accent)" : "var(--text-muted)"}
                          strokeWidth={bridgesAmToPm ? "2.2" : "1.2"}
                          strokeOpacity={bridgesAmToPm ? "0.95" : "0.45"}
                          vectorEffect="non-scaling-stroke"
                        />
                        <polygon
                          points="12,19 20,19 16,26"
                          fill={bridgesAmToPm ? "var(--accent)" : "var(--text-muted)"}
                          fillOpacity={bridgesAmToPm ? "1" : "0.6"}
                        />
                      </svg>
                    </div>

                    {/* Row 2: PM (12:00 -> 00:00) */}
                    {renderHalfRow(day, "PM")}

                    {/* Flow Connector Arrow: End of PM (00:00) -> Next Day AM (00:00) */}
                    {!isLastDay && (
                      <div className="relative h-9 mx-11" dir="ltr" aria-hidden="true">
                        <svg
                          viewBox="0 0 1000 44"
                          preserveAspectRatio="none"
                          className="w-full h-full overflow-visible"
                        >
                          <path
                            d="M 986 0 L 986 14 Q 986 20 978 20 L 24 20 Q 16 20 16 26 L 16 41"
                            fill="none"
                            stroke={
                              bridgesPmToNextDay ? "var(--accent)" : "var(--text-muted)"
                            }
                            strokeWidth={bridgesPmToNextDay ? "2.2" : "1.2"}
                            strokeOpacity={bridgesPmToNextDay ? "0.95" : "0.42"}
                            vectorEffect="non-scaling-stroke"
                          />
                          <polygon
                            points="12,36 20,36 16,43"
                            fill={
                              bridgesPmToNextDay ? "var(--accent)" : "var(--text-muted)"
                            }
                            fillOpacity={bridgesPmToNextDay ? "1" : "0.6"}
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
