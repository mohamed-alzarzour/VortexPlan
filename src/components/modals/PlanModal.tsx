"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Layers,
  Trash2,
  X,
} from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import {
  CATEGORY_PRESETS,
  COLOR_SWATCHES,
  isPlanReminder,
  type Plan,
  type PlanCategory,
  type PlanPriority,
} from "@/types/vortex";
import { findConflicts, findNextFreeSlot } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getDefaultSlot(): { start: string; end: string } {
  const now = new Date();
  const nextQuarter = Math.ceil(now.getTime() / (15 * 60_000)) * (15 * 60_000);
  const start = new Date(nextQuarter + 15 * 60_000);
  const end = new Date(start.getTime() + 60 * 60_000);
  return {
    start: toLocalDateTimeInput(start),
    end: toLocalDateTimeInput(end),
  };
}

const CATEGORIES: PlanCategory[] = [
  "work",
  "focus",
  "study",
  "meeting",
  "health",
  "personal",
  "break",
];

const PRIORITIES: PlanPriority[] = ["low", "medium", "high", "urgent"];
const QUICK_DURATIONS = [30, 60, 90, 120, 180];

function PlanModalContent() {
  const {
    plans,
    settings,
    editingPlan,
    prefillStart,
    prefillEnd,
    prefillUnscheduled,
    closeModal,
    addPlan,
    updatePlan,
    togglePlanComplete,
    deletePlan,
  } = useVortexStore();

  const t = TRANSLATIONS[settings.language];
  const locale = getLocaleCode(settings.language);

  const initialDefaults = useMemo(() => {
    if (editingPlan) {
      const reminder = isPlanReminder(editingPlan);
      const hasSchedule = Boolean(editingPlan.startTime);
      const fallback = getDefaultSlot();
      const scheduleMode: "block" | "reminder" | "unscheduled" = reminder
        ? "reminder"
        : hasSchedule || (!prefillUnscheduled && Boolean(prefillStart))
        ? "block"
        : "unscheduled";
      return {
        title: editingPlan.title,
        description: editingPlan.description,
        scheduleMode,
        startInput: editingPlan.startTime
          ? toLocalDateTimeInput(new Date(editingPlan.startTime))
          : prefillStart
          ? toLocalDateTimeInput(prefillStart)
          : fallback.start,
        endInput:
          editingPlan.endTime && !reminder
            ? toLocalDateTimeInput(new Date(editingPlan.endTime))
            : editingPlan.startTime
            ? toLocalDateTimeInput(
                new Date(new Date(editingPlan.startTime).getTime() + 60 * 60_000)
              )
            : prefillEnd
            ? toLocalDateTimeInput(prefillEnd)
            : fallback.end,
        category: editingPlan.category,
        priority: editingPlan.priority,
        color: editingPlan.color,
        allowOverlap: editingPlan.allowOverlap,
      };
    }

    const fallback = getDefaultSlot();
    return {
      title: "",
      description: "",
      scheduleMode: (prefillUnscheduled ? "unscheduled" : "block") as
        | "block"
        | "reminder"
        | "unscheduled",
      startInput: prefillStart ? toLocalDateTimeInput(prefillStart) : fallback.start,
      endInput: prefillEnd
        ? toLocalDateTimeInput(prefillEnd)
        : prefillStart
        ? toLocalDateTimeInput(new Date(prefillStart.getTime() + 60 * 60_000))
        : fallback.end,
      category: "work" as PlanCategory,
      priority: "medium" as PlanPriority,
      color: CATEGORY_PRESETS.work.color,
      allowOverlap: false,
    };
  }, [editingPlan, prefillStart, prefillEnd, prefillUnscheduled]);

  const [title, setTitle] = useState(initialDefaults.title);
  const [description, setDescription] = useState(initialDefaults.description);
  const [scheduleMode, setScheduleMode] = useState<
    "block" | "reminder" | "unscheduled"
  >(initialDefaults.scheduleMode);
  const [startInput, setStartInput] = useState(initialDefaults.startInput);
  const [endInput, setEndInput] = useState(initialDefaults.endInput);
  const [category, setCategory] = useState<PlanCategory>(initialDefaults.category);
  const [priority, setPriority] = useState<PlanPriority>(initialDefaults.priority);
  const [color, setColor] = useState(initialDefaults.color);
  const [allowOverlap, setAllowOverlap] = useState(initialDefaults.allowOverlap);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isScheduled = scheduleMode === "block";
  const isReminderMode = scheduleMode === "reminder";

  const parsedStart = useMemo(
    () => ((isScheduled || isReminderMode) && startInput ? new Date(startInput) : null),
    [isScheduled, isReminderMode, startInput]
  );
  const parsedEnd = useMemo(
    () => (isScheduled && endInput ? new Date(endInput) : null),
    [isScheduled, endInput]
  );

  const isRangeValid = Boolean(
    scheduleMode === "unscheduled" ||
      (isReminderMode && parsedStart && !Number.isNaN(parsedStart.getTime())) ||
      (isScheduled &&
        parsedStart &&
        parsedEnd &&
        !Number.isNaN(parsedStart.getTime()) &&
        !Number.isNaN(parsedEnd.getTime()) &&
        parsedEnd.getTime() > parsedStart.getTime())
  );

  // Live conflict check against all active scheduled plans!
  const conflicts = useMemo(() => {
    if (!isScheduled || !parsedStart || !parsedEnd || !isRangeValid) return [];
    return findConflicts(parsedStart, parsedEnd, plans, editingPlan?.id);
  }, [isScheduled, parsedStart, parsedEnd, isRangeValid, plans, editingPlan?.id]);

  // Precompute suggested next free slot whenever conflicts exist
  const suggestedSlot = useMemo(() => {
    if (conflicts.length === 0 || !parsedStart || !parsedEnd) return null;
    const durationMs = parsedEnd.getTime() - parsedStart.getTime();
    return findNextFreeSlot(durationMs, parsedStart, plans, editingPlan?.id);
  }, [conflicts, parsedStart, parsedEnd, plans, editingPlan?.id]);

  const formatTimeShort = (d: Date) =>
    d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const formatDateTimeShort = (d: Date) =>
    d.toLocaleString(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const handleQuickDuration = (minutes: number) => {
    const start = parsedStart && !Number.isNaN(parsedStart.getTime()) ? parsedStart : new Date();
    const end = new Date(start.getTime() + minutes * 60_000);
    setEndInput(toLocalDateTimeInput(end));
    setAllowOverlap(false);
    setErrorMsg(null);
  };

  const handleAutoShift = () => {
    if (!suggestedSlot) return;
    setStartInput(toLocalDateTimeInput(suggestedSlot.start));
    setEndInput(toLocalDateTimeInput(suggestedSlot.end));
    setAllowOverlap(false);
    setErrorMsg(null);
  };

  const handleCategorySelect = (cat: PlanCategory) => {
    setCategory(cat);
    setColor(CATEGORY_PRESETS[cat].color);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg(t.modal.titleRequired);
      return;
    }

    if ((isScheduled || isReminderMode) && !isRangeValid) {
      setErrorMsg(t.modal.invalidTimeRange);
      return;
    }

    // Require explicit confirmation when a conflict exists
    if (isScheduled && conflicts.length > 0 && !allowOverlap) {
      setErrorMsg(t.conflict.reviewBeforeSave);
      return;
    }

    const startIso =
      (isScheduled || isReminderMode) && parsedStart
        ? parsedStart.toISOString()
        : null;
    const endIso = isReminderMode
      ? startIso
      : isScheduled && parsedEnd
      ? parsedEnd.toISOString()
      : null;

    const payload = {
      title: cleanTitle,
      description: description.trim(),
      startTime: startIso,
      endTime: endIso,
      isReminder: isReminderMode,
      color,
      category,
      priority,
      status: (editingPlan?.status ?? "pending") as Plan["status"],
      allowOverlap: isScheduled && conflicts.length > 0 ? allowOverlap : false,
    };

    if (editingPlan) {
      await updatePlan(editingPlan.id, payload);
    } else {
      await addPlan(payload);
    }

    closeModal();
  };

  const handleDelete = async () => {
    if (!editingPlan) return;
    await deletePlan(editingPlan.id);
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-lg max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto vp-glass-strong rounded-t-3xl sm:rounded-3xl vp-pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--surface-strong)] backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <span
              className="w-3.5 h-3.5 rounded-full"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 12px ${color}`,
              }}
            />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {editingPlan ? t.modal.editTitle : t.modal.createTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeModal}
            aria-label={t.actions.close}
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              {t.modal.titleLabel}
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t.modal.titlePlaceholder}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
          </div>

          {/* 3-Way Schedule Type Selector: Time Block | Reminder Pin | Unscheduled To-Do */}
          <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2.5">
            <div className="flex items-center gap-2">
              {isReminderMode ? (
                <Bell className="w-4 h-4 text-[var(--accent)] shrink-0" />
              ) : (
                <CalendarClock className="w-4 h-4 text-[var(--accent)] shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.modal.scheduleToggle}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {t.modal.scheduleHint}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["block", t.modal.modeBlock],
                  ["reminder", t.modal.modeReminder],
                  ["unscheduled", t.modal.modeUnscheduled],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setScheduleMode(mode);
                    setAllowOverlap(false);
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    scheduleMode === mode
                      ? "vp-btn-primary border-transparent"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Reminder Single-Timestamp Input */}
          {isReminderMode && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.modal.reminderTime}
              </label>
              <input
                type="datetime-local"
                value={startInput}
                onChange={(e) => {
                  setStartInput(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}

          {/* Start / End Time & Quick Durations */}
          {isScheduled && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    {t.modal.startTime}
                  </label>
                  <input
                    type="datetime-local"
                    value={startInput}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setStartInput(nextStart);
                      // Keep duration preserved when moving start time if valid
                      if (parsedStart && parsedEnd && nextStart) {
                        const dur = parsedEnd.getTime() - parsedStart.getTime();
                        if (dur > 0) {
                          const newStartDate = new Date(nextStart);
                          if (!Number.isNaN(newStartDate.getTime())) {
                            setEndInput(
                              toLocalDateTimeInput(
                                new Date(newStartDate.getTime() + dur)
                              )
                            );
                          }
                        }
                      }
                      setAllowOverlap(false);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    {t.modal.endTime}
                  </label>
                  <input
                    type="datetime-local"
                    value={endInput}
                    onChange={(e) => {
                      setEndInput(e.target.value);
                      setAllowOverlap(false);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              {/* Quick Duration Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--text-muted)] me-1">
                  {t.modal.quickDuration}:
                </span>
                {QUICK_DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleQuickDuration(mins)}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {mins >= 60
                      ? `${mins / 60}${t.timeline.hoursShort}`
                      : `${mins}${t.timeline.minutesShort}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SMART CONFLICT DETECTION & MULTITASKING PANEL */}
          {isScheduled && conflicts.length > 0 && (
            <div
              className={`rounded-2xl p-4 border transition-all ${
                allowOverlap
                  ? "bg-emerald-500/10 border-emerald-500/40"
                  : "bg-amber-500/10 border-amber-500/45"
              }`}
            >
              <div className="flex items-start gap-2.5 mb-2.5">
                {allowOverlap ? (
                  <Layers className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <h4
                    className={`text-sm font-bold ${
                      allowOverlap ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {t.conflict.title}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {t.conflict.subtitle}
                  </p>
                </div>
              </div>

              {/* List of overlapping missions */}
              <div className="space-y-1.5 mb-3">
                {conflicts.map((c) => (
                  <div
                    key={c.plan.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: c.plan.color }}
                      />
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {c.plan.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-[var(--text-secondary)]">
                      <span>
                        {formatTimeShort(new Date(c.plan.startTime!))}–
                        {formatTimeShort(new Date(c.plan.endTime!))}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-400 font-semibold">
                        {c.overlapMinutes} {t.conflict.overlapMinutes}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
                {t.conflict.question}
              </p>

              {/* Resolution Choices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAllowOverlap(true);
                    setErrorMsg(null);
                  }}
                  className={`p-2.5 rounded-xl border text-start transition-all cursor-pointer ${
                    allowOverlap
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                      : "bg-[var(--surface)] border-[var(--border)] hover:border-emerald-400/60"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.conflict.allowMultitask}</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                    {t.conflict.allowMultitaskDesc}
                  </p>
                </button>

                {suggestedSlot && (
                  <button
                    type="button"
                    onClick={handleAutoShift}
                    className="p-2.5 rounded-xl border bg-[var(--surface)] border-[var(--border)] hover:border-[var(--accent)] text-start transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{t.conflict.autoShift}</span>
                    </div>
                    <p className="text-[11px] text-[var(--accent)] font-mono mt-1">
                      {formatDateTimeShort(suggestedSlot.start)}
                    </p>
                  </button>
                )}
              </div>

              {allowOverlap && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{t.conflict.multitaskConfirmed}</span>
                </div>
              )}
            </div>
          )}

          {/* Category & Color */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                {t.modal.category}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  const preset = CATEGORY_PRESETS[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategorySelect(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        active
                          ? "border-transparent text-white shadow-sm"
                          : "bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                      style={active ? { backgroundColor: preset.color } : undefined}
                    >
                      {t.categories[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Color Swatches */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  {t.modal.color}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => setColor(sw)}
                      aria-label={`Color ${sw}`}
                      className={`w-7 h-7 rounded-lg transition-transform cursor-pointer flex items-center justify-center ${
                        color === sw
                          ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-base)]"
                          : "hover:scale-105 opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: sw }}
                    >
                      {color === sw && <Check className="w-3.5 h-3.5 text-slate-950" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  {t.modal.priority}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PRIORITIES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        priority === p
                          ? "bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--accent)]"
                          : "bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {t.priorities[p]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              {t.modal.descriptionLabel}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.modal.descriptionPlaceholder}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-medium text-rose-400">
              {errorMsg}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center gap-2">
              {editingPlan && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      await togglePlanComplete(editingPlan.id);
                      closeModal();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {editingPlan.status === "completed"
                        ? t.actions.reopen
                        : t.actions.markDone}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t.actions.delete}</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 ms-auto">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full text-xs font-semibold vp-btn-primary transition-all cursor-pointer"
              >
                {editingPlan ? t.actions.update : t.actions.create}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PlanModal() {
  const { modalOpen, editingPlan, prefillStart, prefillUnscheduled } = useVortexStore();
  if (!modalOpen) return null;

  const modalKey = `${editingPlan?.id ?? "new"}-${prefillStart?.getTime() ?? 0}-${prefillUnscheduled}`;
  return <PlanModalContent key={modalKey} />;
}

