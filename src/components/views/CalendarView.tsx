"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Plus,
} from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { assignPlanLanes } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";
import { isPlanReminder, type Plan } from "@/types/vortex";

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const safeSpan = Math.min(358, Math.max(6, endDeg - startDeg));
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, startDeg + safeSpan);
  const largeArc = safeSpan > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(
    2
  )} ${end.y.toFixed(2)}`;
}

function getDayArcSegments(dayDate: Date, dayPlans: Plan[]) {
  const dayStartMs = new Date(
    dayDate.getFullYear(),
    dayDate.getMonth(),
    dayDate.getDate(),
    0,
    0,
    0
  ).getTime();
  const dayLenMs = 24 * 60 * 60 * 1000;

  return dayPlans
    .filter((p) => Boolean(p.startTime))
    .map((p) => {
      const reminder = isPlanReminder(p);
      const s = Math.max(0, (new Date(p.startTime!).getTime() - dayStartMs) / dayLenMs);
      if (reminder) {
        return {
          id: p.id,
          color: p.color,
          startDeg: s * 360,
          endDeg: s * 360,
          isReminder: true,
          completed: p.status === "completed",
        };
      }
      if (!p.endTime) return null;
      const e = Math.min(1, (new Date(p.endTime).getTime() - dayStartMs) / dayLenMs);
      if (e <= s) return null;
      return {
        id: p.id,
        color: p.color,
        startDeg: s * 360,
        endDeg: e * 360,
        isReminder: false,
        completed: p.status === "completed",
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

/**
 * Signature VortexPlan Calendar Motif:
 * A miniature 24-hour orbital ring displaying every scheduled plan at its exact clock angle.
 */
function DayOrbitalRing({
  dayDate,
  dayPlans,
  dayNumber,
  isToday,
  isSelected,
  size = 52,
}: {
  dayDate: Date;
  dayPlans: Plan[];
  dayNumber: number;
  isToday: boolean;
  isSelected: boolean;
  size?: number;
}) {
  const arcs = useMemo(
    () => getDayArcSegments(dayDate, dayPlans),
    [dayDate, dayPlans]
  );

  const cx = 32;
  const cy = 32;
  const r = 24;

  return (
    <div
      style={size === 52 ? undefined : { width: size, height: size }}
      className={`relative flex items-center justify-center shrink-0 ${
        size === 52 ? "w-10 h-10 sm:w-[52px] sm:h-[52px]" : ""
      }`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {/* Base subtle 24h orbit ring */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={isSelected ? "var(--accent-soft)" : "none"}
          stroke={isSelected ? "var(--accent)" : "var(--border)"}
          strokeWidth={isSelected ? 1.5 : 1.8}
          strokeOpacity={isSelected ? 0.55 : 0.9}
        />

        {/* 4 minimal compass dial dots (00, 06, 12, 18) */}
        {[0, 90, 180, 270].map((deg) => {
          const pt = polarToCartesian(cx, cy, r + 4.5, deg);
          return (
            <circle
              key={deg}
              cx={pt.x}
              cy={pt.y}
              r={0.85}
              fill="var(--text-muted)"
              opacity={isSelected || dayPlans.length > 0 ? 0.5 : 0.2}
            />
          );
        })}

        {/* Colored plan arcs & reminder pinpoint dots mapped to their real hours */}
        {arcs.map((arc) =>
          arc.isReminder ? (
            (() => {
              const pt = polarToCartesian(cx, cy, r, arc.startDeg);
              return (
                <circle
                  key={arc.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={3.2}
                  fill={arc.color}
                  stroke="var(--bg-base)"
                  strokeWidth={1.1}
                  opacity={arc.completed ? 0.4 : 1}
                />
              );
            })()
          ) : (
            <path
              key={arc.id}
              d={describeArc(cx, cy, r, arc.startDeg, arc.endDeg)}
              fill="none"
              stroke={arc.color}
              strokeWidth={4.2}
              strokeLinecap="round"
              opacity={arc.completed ? 0.4 : 0.96}
            />
          )
        )}

        {/* Today accent pinpoint at top */}
        {isToday && (
          <circle cx={cx} cy={cy - r} r={2.8} fill="var(--accent)" />
        )}
      </svg>

      <span
        className={`absolute font-mono text-xs transition-colors ${
          isToday
            ? "font-bold text-[var(--accent)]"
            : isSelected
            ? "font-bold text-[var(--text-primary)]"
            : "font-medium text-[var(--text-secondary)]"
        }`}
      >
        {dayNumber}
      </span>
    </div>
  );
}

/**
 * Large 24-hour Orbital Focus Dial for the Selected Day Inspector
 */
function SelectedDayOrbitalDial({
  dayDate,
  dayPlans,
  hoursLabel,
  freeLabel,
}: {
  dayDate: Date;
  dayPlans: Plan[];
  hoursLabel: string;
  freeLabel: string;
}) {
  const arcs = useMemo(
    () => getDayArcSegments(dayDate, dayPlans),
    [dayDate, dayPlans]
  );

  const totalMinutes = useMemo(() => {
    return dayPlans.reduce((sum, p) => {
      if (isPlanReminder(p) || !p.startTime || !p.endTime) return sum;
      return (
        sum +
        Math.max(
          0,
          Math.round(
            (new Date(p.endTime).getTime() - new Date(p.startTime).getTime()) /
              60_000
          )
        )
      );
    }, 0);
  }, [dayPlans]);

  const hoursFormatted =
    totalMinutes > 0
      ? (totalMinutes / 60).toFixed(totalMinutes % 60 === 0 ? 0 : 1)
      : "0";

  const cx = 80;
  const cy = 80;
  const r = 60;

  return (
    <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 160 160" className="w-full h-full">
        {/* 24 subtle clock ticks */}
        {Array.from({ length: 24 }, (_, h) => {
          const isMajor = h % 6 === 0;
          const p1 = polarToCartesian(cx, cy, r + 7, h * 15);
          const p2 = polarToCartesian(cx, cy, r + (isMajor ? 12 : 9.5), h * 15);
          return (
            <line
              key={h}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="var(--text-muted)"
              strokeWidth={isMajor ? 1.5 : 0.8}
              opacity={isMajor ? 0.65 : 0.25}
            />
          );
        })}

        {/* Main subtle track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="var(--vortex-track)"
          strokeWidth={7}
        />

        {/* Plan arcs & reminder pins */}
        {arcs.map((arc) =>
          arc.isReminder ? (
            (() => {
              const pt = polarToCartesian(cx, cy, r, arc.startDeg);
              return (
                <circle
                  key={arc.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={5.2}
                  fill={arc.color}
                  stroke="var(--bg-base)"
                  strokeWidth={1.8}
                  opacity={arc.completed ? 0.45 : 1}
                />
              );
            })()
          ) : (
            <path
              key={arc.id}
              d={describeArc(cx, cy, r, arc.startDeg, arc.endDeg)}
              fill="none"
              stroke={arc.color}
              strokeWidth={8}
              strokeLinecap="round"
              opacity={arc.completed ? 0.45 : 0.98}
            />
          )
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        {totalMinutes > 0 ? (
          <>
            <span className="text-2xl font-mono font-bold text-[var(--text-primary)] leading-none">
              {hoursFormatted}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] mt-1">
              {hoursLabel}
            </span>
          </>
        ) : (
          <span className="text-[11px] font-medium text-[var(--text-muted)] px-4">
            {freeLabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function CalendarView() {
  const { plans, settings, openCreateModal, openEditModal } = useVortexStore();
  const t = TRANSLATIONS[settings.language];
  const locale = getLocaleCode(settings.language);

  const [today] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [viewMonth, setViewMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDay, setSelectedDay] = useState<Date>(() => today);

  const laneMap = useMemo(() => assignPlanLanes(plans), [plans]);

  const plansByDate = useMemo(() => {
    const map = new Map<string, Plan[]>();
    for (const p of plans) {
      if (!p.startTime) continue;
      const key = dateKey(new Date(p.startTime));
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    for (const [, list] of map) {
      list.sort(
        (a, b) =>
          new Date(a.startTime!).getTime() - new Date(b.startTime!).getTime()
      );
    }
    return map;
  }, [plans]);

  // 42-day Month Grid
  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const startGrid = new Date(year, month, 1 - firstDayWeekday);

    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(
        startGrid.getFullYear(),
        startGrid.getMonth(),
        startGrid.getDate() + idx
      );
      return {
        date: d,
        key: dateKey(d),
        inMonth: d.getMonth() === month,
        isToday: dateKey(d) === dateKey(today),
        isSelected: dateKey(d) === dateKey(selectedDay),
      };
    });
  }, [viewMonth, today, selectedDay]);

  // 7-day Week Strip centered around selectedDay's week
  const weekDays = useMemo(() => {
    const start = new Date(selectedDay);
    start.setDate(selectedDay.getDate() - selectedDay.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + i
      );
      return {
        date: d,
        key: dateKey(d),
        isToday: dateKey(d) === dateKey(today),
        isSelected: dateKey(d) === dateKey(selectedDay),
      };
    });
  }, [selectedDay, today]);

  const selectedPlans = plansByDate.get(dateKey(selectedDay)) ?? [];

  const monthName = viewMonth.toLocaleDateString(locale, { month: "long" });
  const yearNum = viewMonth.getFullYear();

  const handleStep = (delta: number) => {
    if (viewMode === "month") {
      setViewMonth(
        new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1)
      );
    } else {
      const next = new Date(selectedDay);
      next.setDate(selectedDay.getDate() + delta * 7);
      setSelectedDay(next);
      setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const handleAddOnDay = (day: Date, hour = 10) => {
    const start = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hour,
      0
    );
    const end = new Date(start.getTime() + 60 * 60_000);
    openCreateModal({ start, end });
  };

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-7 py-5 sm:py-7 pb-28 md:pb-20 space-y-6 sm:space-y-8">
      {/* Editorial Swiss Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]">
              {monthName}
            </h1>
            <span className="text-xl sm:text-2xl font-mono font-light text-[var(--text-muted)]">
              {yearNum}
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t.calendar.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month / Week Switch */}
          <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                viewMode === "month"
                  ? "bg-[var(--text-primary)] text-[var(--bg-base)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.calendar.monthView}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                viewMode === "week"
                  ? "bg-[var(--text-primary)] text-[var(--bg-base)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.calendar.weekView}
            </button>
          </div>

          {/* Navigation Arrows + Today */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Previous"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelectedDay(today);
              }}
              className="px-3 py-1 rounded-full text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
            >
              {t.calendar.today}
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Next"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Orbital Month Grid OR Editorial Week Flow */}
        <div className="lg:col-span-8">
          {viewMode === "month" ? (
            <div>
              {/* Weekday Header Row */}
              <div className="grid grid-cols-7 mb-3">
                {t.calendar.weekdaysShort.map((dayName) => (
                  <div
                    key={dayName}
                    className="text-center text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)] py-1"
                  >
                    {dayName}
                  </div>
                ))}
              </div>

              {/* Borderless Orbital Constellation Grid */}
              <div className="grid grid-cols-7 border-t border-[var(--border)]">
                {calendarDays.map((cell) => {
                  const dayPlans = plansByDate.get(cell.key) ?? [];
                  const hasOverlap = dayPlans.some(
                    (p) => laneMap.get(p.id)?.hasOverlap
                  );

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => setSelectedDay(cell.date)}
                      className={`group relative py-2 sm:py-3.5 px-0.5 sm:px-1 border-b border-[var(--border)] flex flex-col items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer rounded-xl sm:rounded-2xl ${
                        cell.isSelected
                          ? "bg-[var(--surface-subtle)]"
                          : "hover:bg-[var(--surface-subtle)]"
                      } ${!cell.inMonth ? "opacity-30" : ""}`}
                    >
                      <DayOrbitalRing
                        dayDate={cell.date}
                        dayPlans={dayPlans}
                        dayNumber={cell.date.getDate()}
                        isToday={cell.isToday}
                        isSelected={cell.isSelected}
                        size={52}
                      />

                      {/* Subtle minimal plan indicators underneath */}
                      <div className="h-4 flex items-center justify-center gap-1 max-w-full px-1">
                        {dayPlans.slice(0, 3).map((p) => (
                          <span
                            key={p.id}
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                        ))}
                        {dayPlans.length > 3 && (
                          <span className="text-[9px] font-mono text-[var(--text-muted)]">
                            +{dayPlans.length - 3}
                          </span>
                        )}
                        {hasOverlap && (
                          <Layers className="w-2.5 h-2.5 text-[var(--accent)]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Editorial 7-Day Week Flow Strip */
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2.5">
              {weekDays.map((day) => {
                const dayPlans = plansByDate.get(day.key) ?? [];
                return (
                  <div
                    key={day.key}
                    onClick={() => setSelectedDay(day.date)}
                    className={`rounded-3xl p-3 border transition-all cursor-pointer flex flex-col justify-between min-h-[280px] ${
                      day.isSelected
                        ? "border-[var(--accent)] bg-[var(--surface)]"
                        : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div>
                      <div className="flex flex-col items-center gap-1 pb-3 border-b border-[var(--border)]">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                          {day.date.toLocaleDateString(locale, {
                            weekday: "short",
                          })}
                        </span>
                        <DayOrbitalRing
                          dayDate={day.date}
                          dayPlans={dayPlans}
                          dayNumber={day.date.getDate()}
                          isToday={day.isToday}
                          isSelected={day.isSelected}
                          size={44}
                        />
                      </div>

                      <div className="mt-3 space-y-2">
                        {dayPlans.map((plan) => (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(plan);
                            }}
                            className="w-full text-start p-2 rounded-xl bg-[var(--bg-base)]/60 border-s-2 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                            style={{ borderInlineStartColor: plan.color }}
                          >
                            <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                              {plan.title}
                            </div>
                            {plan.startTime && (
                              <div className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                                {new Date(plan.startTime).toLocaleTimeString(
                                  locale,
                                  { hour: "2-digit", minute: "2-digit" }
                                )}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddOnDay(day.date);
                      }}
                      aria-label={t.calendar.addOnDay}
                      className="mt-3 w-full py-1.5 rounded-xl text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Architectural Day Focus Inspector with Live 24h Orbital Dial */}
        <aside className="lg:col-span-4 vp-glass rounded-3xl p-6 space-y-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--accent)]">
                {t.calendar.selectedDay}
              </span>
              <h2 className="text-xl font-semibold text-[var(--text-primary)] mt-1">
                {selectedDay.toLocaleDateString(locale, {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleAddOnDay(selectedDay)}
              className="w-9 h-9 rounded-full vp-btn-primary flex items-center justify-center shrink-0 cursor-pointer"
              title={t.calendar.addOnDay}
              aria-label={t.calendar.addOnDay}
            >
              <Plus className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>

          {/* Interactive 24h Orbital Summary Dial */}
          <div className="py-2">
            <SelectedDayOrbitalDial
              dayDate={selectedDay}
              dayPlans={selectedPlans}
              hoursLabel={t.calendar.hoursPlanned}
              freeLabel={t.calendar.freeDay}
            />
          </div>

          {/* Hairline Agenda List */}
          <div className="border-t border-[var(--border)] pt-4 space-y-2.5">
            {selectedPlans.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-6">
                {t.calendar.noPlansDay}
              </p>
            ) : (
              selectedPlans.map((plan) => {
                const reminder = isPlanReminder(plan);
                const hasOverlap = !reminder && laneMap.get(plan.id)?.hasOverlap;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => openEditModal(plan)}
                    className="w-full text-start p-3 rounded-2xl bg-[var(--surface-subtle)] border border-transparent hover:border-[var(--border-strong)] transition-all flex items-center gap-3 cursor-pointer"
                  >
                    {reminder ? (
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${plan.color}25`,
                          color: plan.color,
                        }}
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span
                        className="w-1.5 h-9 rounded-full shrink-0"
                        style={{ backgroundColor: plan.color }}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-medium truncate ${
                            plan.status === "completed"
                              ? "line-through text-[var(--text-muted)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {plan.title}
                        </span>
                        {hasOverlap && (
                          <Layers className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                        )}
                      </div>
                      {plan.startTime && (
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-[var(--text-muted)]">
                          {reminder ? (
                            <Bell className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>
                            {new Date(plan.startTime).toLocaleTimeString(locale, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {!reminder && plan.endTime && (
                              <>
                                {" – "}
                                {new Date(plan.endTime).toLocaleTimeString(locale, {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
