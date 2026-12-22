"use client";

import React, { useMemo } from "react";
import { Bell, Check, Clock, Layers, Trash2 } from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { assignPlanLanes } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";
import { isPlanReminder, type Plan } from "@/types/vortex";

export function TimelineView() {
  const {
    plans,
    settings,
    openEditModal,
    togglePlanComplete,
    deletePlan,
  } = useVortexStore();

  const t = TRANSLATIONS[settings.language];
  const locale = getLocaleCode(settings.language);
  const laneMap = useMemo(() => assignPlanLanes(plans), [plans]);

  const grouped = useMemo(() => {
    const scheduled = plans
      .filter((p) => Boolean(p.startTime))
      .sort(
        (a, b) =>
          new Date(a.startTime!).getTime() - new Date(b.startTime!).getTime()
      );

    const groups: { key: string; date: Date; items: Plan[] }[] = [];
    for (const plan of scheduled) {
      const d = new Date(plan.startTime!);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const existing = groups.find((g) => g.key === key);
      if (existing) {
        existing.items.push(plan);
      } else {
        groups.push({ key, date: d, items: [plan] });
      }
    }
    return groups;
  }, [plans]);

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-6 pb-28 md:pb-20 space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          {t.timeline.title}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {t.timeline.subtitle}
        </p>
      </div>

      {grouped.length === 0 ? (
        <div className="vp-glass rounded-3xl p-12 text-center text-sm text-[var(--text-secondary)]">
          {t.timeline.empty}
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map((group) => (
            <section key={group.key} className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--accent)] px-1">
                {group.date.toLocaleDateString(locale, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </h2>

              <div className="space-y-2.5 ps-5 border-s-2 border-[var(--border)]">
                {group.items.map((plan) => {
                  const start = new Date(plan.startTime!);
                  const reminder = isPlanReminder(plan);
                  const end = plan.endTime ? new Date(plan.endTime) : start;
                  const mins = reminder
                    ? 0
                    : Math.max(
                        1,
                        Math.round((end.getTime() - start.getTime()) / 60000)
                      );
                  const isDone = plan.status === "completed";
                  const hasOverlap = !reminder && laneMap.get(plan.id)?.hasOverlap;

                  if (reminder) {
                    return (
                      <div key={plan.id} className="relative py-1">
                        {/* Crisp Reminder Point Marker Cut on the Timeline Spine */}
                        <span
                          className="absolute -start-[29px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full flex items-center justify-center ring-4 ring-[var(--bg-base)] shadow-sm"
                          style={{ backgroundColor: plan.color }}
                        >
                          <Bell className="w-2.5 h-2.5 text-slate-950" />
                        </span>

                        <div
                          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-dashed bg-[var(--surface-subtle)] hover:border-[var(--accent)] transition-all ${
                            isDone ? "opacity-55" : ""
                          }`}
                          style={{ borderColor: `${plan.color}66` }}
                        >
                          <button
                            type="button"
                            onClick={() => togglePlanComplete(plan.id)}
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isDone
                                ? "bg-emerald-500 border-emerald-500 text-slate-950"
                                : "border-[var(--border-strong)] hover:border-[var(--accent)]"
                            }`}
                          >
                            {isDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(plan)}
                            className="flex-1 min-w-0 flex flex-wrap items-center gap-2 text-start cursor-pointer"
                          >
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0"
                              style={{
                                backgroundColor: `${plan.color}24`,
                                color: plan.color,
                              }}
                            >
                              <Bell className="w-2.5 h-2.5" />
                              {start.toLocaleTimeString(locale, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span
                              className={`text-xs font-semibold truncate ${
                                isDone
                                  ? "line-through text-[var(--text-muted)]"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {plan.title}
                            </span>
                            {plan.description && (
                              <span className="text-[11px] text-[var(--text-muted)] truncate">
                                — {plan.description}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => deletePlan(plan.id)}
                            aria-label={t.actions.delete}
                            className="p-1 rounded-full text-[var(--text-muted)] hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={plan.id} className="relative">
                      {/* Timeline Node Dot */}
                      <span
                        className="absolute -start-[27px] top-5 w-3 h-3 rounded-full ring-4 ring-[var(--bg-base)]"
                        style={{ backgroundColor: plan.color }}
                      />

                      <div
                        className={`vp-glass rounded-2xl p-4 flex items-start justify-between gap-3 hover:border-[var(--border-strong)] transition-all ${
                          isDone ? "opacity-60" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => togglePlanComplete(plan.id)}
                            className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isDone
                                ? "bg-emerald-500 border-emerald-500 text-slate-950"
                                : "border-[var(--border-strong)] hover:border-[var(--accent)]"
                            }`}
                          >
                            {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>

                          <div
                            className="min-w-0 flex-1 cursor-pointer"
                            onClick={() => openEditModal(plan)}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                className={`text-sm font-semibold ${
                                  isDone
                                    ? "line-through text-[var(--text-muted)]"
                                    : "text-[var(--text-primary)]"
                                }`}
                              >
                                {plan.title}
                              </h3>
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                                style={{
                                  backgroundColor: `${plan.color}22`,
                                  color: plan.color,
                                }}
                              >
                                {t.categories[plan.category]}
                              </span>
                              {(hasOverlap || plan.allowOverlap) && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-400">
                                  <Layers className="w-3 h-3" />
                                  {t.timeline.multitaskTag}
                                </span>
                              )}
                            </div>

                            {plan.description && (
                              <p className="text-xs text-[var(--text-secondary)] mt-1">
                                {plan.description}
                              </p>
                            )}

                            <div className="flex items-center gap-3 mt-2 text-xs font-mono text-[var(--text-muted)]">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {start.toLocaleTimeString(locale, {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                                {" – "}
                                {end.toLocaleTimeString(locale, {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              <span>
                                {mins >= 60
                                  ? `${(mins / 60).toFixed(mins % 60 === 0 ? 0 : 1)}${t.timeline.hoursShort}`
                                  : `${mins}${t.timeline.minutesShort}`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => deletePlan(plan.id)}
                          aria-label={t.actions.delete}
                          className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

