"use client";

import React from "react";
import { Bell, Clock, Layers, CheckCircle2 } from "lucide-react";
import { isPlanReminder, type Language, type Plan } from "@/types/vortex";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";

interface PlanTooltipProps {
  plan: Plan | null;
  hasOverlap?: boolean;
  position: { x: number; y: number };
  language: Language;
}

export function PlanTooltip({
  plan,
  hasOverlap,
  position,
  language,
}: PlanTooltipProps) {
  if (!plan) return null;

  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);
  const reminder = isPlanReminder(plan);
  const start = plan.startTime ? new Date(plan.startTime) : null;
  const end = plan.endTime ? new Date(plan.endTime) : null;

  const durationMins =
    !reminder && start && end
      ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000))
      : 0;

  const formatTime = (d: Date) =>
    d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const formatDay = (d: Date) =>
    d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" });

  // Keep tooltip safely inside viewport bounds
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const left = Math.min(Math.max(12, position.x + 18), vw - 290);
  const top = Math.min(Math.max(12, position.y - 24), vh - 170);

  return (
    <div
      style={{ left, top }}
      className="fixed z-50 pointer-events-none w-[268px] vp-glass-strong rounded-2xl p-3.5 transition-opacity duration-150"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0 shadow-sm"
            style={{
              backgroundColor: plan.color,
              boxShadow: `0 0 10px ${plan.color}`,
            }}
          />
          <h4 className="font-semibold text-sm text-[var(--text-primary)] truncate">
            {plan.title}
          </h4>
        </div>
        {plan.status === "completed" && (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
      </div>

      {start && reminder ? (
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mb-1.5 font-mono">
          <Bell className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
          <span>
            {formatDay(start)} • {formatTime(start)}
          </span>
        </div>
      ) : (
        start &&
        end && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mb-1.5 font-mono">
            <Clock className="w-3.5 h-3.5 shrink-0 opacity-70" />
            <span>
              {formatDay(start)} • {formatTime(start)} – {formatTime(end)}
            </span>
          </div>
        )
      )}

      <div className="flex flex-wrap items-center gap-1.5 mt-2">
        {reminder && (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
            style={{
              backgroundColor: `${plan.color}26`,
              color: plan.color,
            }}
          >
            <Bell className="w-3 h-3" />
            {t.modal.reminderBadge}
          </span>
        )}
        <span
          className="px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{
            backgroundColor: `${plan.color}22`,
            color: plan.color,
          }}
        >
          {t.categories[plan.category]}
        </span>
        {durationMins > 0 && (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
            {durationMins >= 60
              ? `${(durationMins / 60).toFixed(durationMins % 60 === 0 ? 0 : 1)}${t.timeline.hoursShort}`
              : `${durationMins}${t.timeline.minutesShort}`}
          </span>
        )}
        {(hasOverlap || plan.allowOverlap) && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-400">
            <Layers className="w-3 h-3" />
            {t.vortex.multitaskBadge}
          </span>
        )}
      </div>

      {plan.description && (
        <p className="mt-2 pt-2 border-t border-[var(--border)] text-xs text-[var(--text-secondary)] line-clamp-2">
          {plan.description}
        </p>
      )}
    </div>
  );
}

