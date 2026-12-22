"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  CalendarPlus,
  Check,
  Clock,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { assignPlanLanes, findNextFreeSlot } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";
import {
  CATEGORY_PRESETS,
  isPlanReminder,
  type Plan,
  type PlanPriority,
} from "@/types/vortex";

type FilterTab = "inbox" | "scheduled" | "completed" | "all";

const PRIORITY_COLORS: Record<PlanPriority, string> = {
  low: "#64748b",
  medium: "#38bdf8",
  high: "#f97316",
  urgent: "#f43f5e",
};

export function TodoView() {
  const {
    plans,
    settings,
    addPlan,
    togglePlanComplete,
    deletePlan,
    openEditModal,
  } = useVortexStore();

  const t = TRANSLATIONS[settings.language];
  const locale = getLocaleCode(settings.language);

  const [quickTitle, setQuickTitle] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [priorityFilter, setPriorityFilter] = useState<PlanPriority | "all">("all");

  const laneMap = useMemo(() => assignPlanLanes(plans), [plans]);

  const counts = useMemo(() => {
    let inbox = 0;
    let scheduled = 0;
    let completed = 0;
    for (const p of plans) {
      if (p.status === "completed") completed++;
      else if (p.startTime) scheduled++;
      else inbox++;
    }
    return { inbox, scheduled, completed, all: plans.length };
  }, [plans]);

  const filteredPlans = useMemo(() => {
    return plans
      .filter((p) => {
        if (activeTab === "inbox") return p.status !== "completed" && !p.startTime;
        if (activeTab === "scheduled")
          return p.status !== "completed" && Boolean(p.startTime);
        if (activeTab === "completed") return p.status === "completed";
        return true;
      })
      .filter((p) => (priorityFilter === "all" ? true : p.priority === priorityFilter))
      .sort((a, b) => {
        if (a.status === "completed" && b.status !== "completed") return 1;
        if (a.status !== "completed" && b.status === "completed") return -1;
        if (a.startTime && b.startTime) {
          return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [plans, activeTab, priorityFilter]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    await addPlan({
      title: trimmed,
      description: "",
      startTime: null,
      endTime: null,
      color: CATEGORY_PRESETS.work.color,
      category: "work",
      priority: "medium",
      status: "pending",
      allowOverlap: false,
    });
    setQuickTitle("");
  };

  const handlePlaceOnVortex = (plan: Plan) => {
    const slot = findNextFreeSlot(60 * 60_000, new Date(Date.now() + 15 * 60_000), plans, plan.id);
    // Open edit modal pre-populated with next free slot so user can confirm or adjust!
    useVortexStore.setState({
      modalOpen: true,
      editingPlan: plan,
      prefillStart: slot.start,
      prefillEnd: slot.end,
      prefillUnscheduled: false,
    });
  };

  const completionPct =
    plans.length > 0 ? Math.round((counts.completed / plans.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-6 pb-28 md:pb-20 space-y-5 sm:space-y-6">
      {/* Header + Subtle Progress */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.todo.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t.todo.subtitle}
          </p>
        </div>

        <div className="vp-glass rounded-2xl px-4 py-2.5 min-w-[180px]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[var(--text-secondary)] font-medium">
              {t.motivation.completedToday}
            </span>
            <span className="font-mono font-bold text-[var(--accent)]">
              {counts.completed}/{plans.length} ({completionPct}%)
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--surface-hover)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Add Unscheduled To-Do */}
      <form
        onSubmit={handleQuickAdd}
        className="vp-glass rounded-2xl p-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder={t.todo.quickAddPlaceholder}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl vp-btn-primary text-xs font-semibold transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.todo.add}</span>
        </button>
      </form>

      {/* Filter Tabs & Priority Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="vp-glass rounded-2xl p-1 flex flex-wrap items-center gap-1">
          {(
            [
              ["all", t.todo.allTab, counts.all],
              ["inbox", t.todo.inboxTab, counts.inbox],
              ["scheduled", t.todo.scheduledTab, counts.scheduled],
              ["completed", t.todo.completedTab, counts.completed],
            ] as const
          ).map(([tab, label, count]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab
                  ? "vp-btn-primary"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-md font-mono text-[10px] ${
                  activeTab === tab
                    ? "bg-black/15 text-current"
                    : "bg-[var(--surface-hover)] text-[var(--text-muted)]"
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "urgent", "high", "medium", "low"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                priorityFilter === p
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {p === "all" ? t.todo.allPriorities : t.priorities[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredPlans.map((plan) => {
          const isDone = plan.status === "completed";
          const reminder = isPlanReminder(plan);
          const hasSchedule = Boolean(plan.startTime);
          const hasOverlap = !reminder && laneMap.get(plan.id)?.hasOverlap;

          return (
            <div
              key={plan.id}
              className={`vp-glass rounded-2xl p-4 flex items-center gap-3.5 transition-all hover:border-[var(--border-strong)] ${
                isDone ? "opacity-65" : ""
              }`}
            >
              {/* Completion Checkbox */}
              <button
                type="button"
                onClick={() => togglePlanComplete(plan.id)}
                aria-label={isDone ? t.actions.reopen : t.actions.markDone}
                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  isDone
                    ? "bg-emerald-500 border-emerald-500 text-slate-950"
                    : "border-[var(--border-strong)] hover:border-[var(--accent)]"
                }`}
              >
                {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </button>

              {/* Color Indicator */}
              <span
                className="w-2.5 h-8 rounded-full shrink-0"
                style={{ backgroundColor: plan.color }}
              />

              {/* Main Info */}
              <div
                className="flex-1 min-w-0 cursor-pointer"
                onClick={() => openEditModal(plan)}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    className={`text-sm font-semibold truncate ${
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
                      backgroundColor: `${PRIORITY_COLORS[plan.priority]}22`,
                      color: PRIORITY_COLORS[plan.priority],
                    }}
                  >
                    {t.priorities[plan.priority]}
                  </span>
                  {(hasOverlap || plan.allowOverlap) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-400">
                      <Layers className="w-3 h-3" />
                      {t.timeline.multitaskTag}
                    </span>
                  )}
                </div>

                {plan.description && (
                  <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                    {plan.description}
                  </p>
                )}

                {hasSchedule && (
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-[var(--text-muted)]">
                    {reminder ? (
                      <Bell className="w-3 h-3 text-[var(--accent)]" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    <span>
                      {new Date(plan.startTime!).toLocaleDateString(locale, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                      {" • "}
                      {new Date(plan.startTime!).toLocaleTimeString(locale, {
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

              {/* Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                {!hasSchedule && !isDone && (
                  <button
                    type="button"
                    onClick={() => handlePlaceOnVortex(plan)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)]/15 text-[var(--accent)] hover:bg-[var(--accent)]/25 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.actions.scheduleOnVortex}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => deletePlan(plan.id)}
                  aria-label={t.actions.delete}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredPlans.length === 0 && (
          <div className="vp-glass rounded-3xl p-10 text-center text-sm text-[var(--text-secondary)]">
            {activeTab === "inbox" ? t.todo.emptyInbox : t.todo.emptyList}
          </div>
        )}
      </div>
    </div>
  );
}

