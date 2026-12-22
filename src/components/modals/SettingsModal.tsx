"use client";

import React, { useRef, useState } from "react";
import {
  Box,
  Brain,
  Check,
  CircleDot,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  LayoutGrid,
  Moon,
  Palette,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { CREATOR_PROFILE } from "@/config/creator";
import { useVortexStore } from "@/store/vortexStore";
import { TRANSLATIONS } from "@/lib/i18n";
import {
  BRAND_PALETTES,
  VORTEX_DAY_PRESETS,
  type BrandPalette,
  type Language,
} from "@/types/vortex";

const LANGUAGES: { code: Language; native: string }[] = [
  { code: "en", native: "English" },
  { code: "ar", native: "العربية" },
  { code: "tr", native: "Türkçe" },
];

const PALETTE_ORDER: BrandPalette[] = ["noir", "nordic", "swiss"];

export function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    settings,
    storageMode,
    authUser,
    guestGeminiKey,
    plans,
    notes,
    links,
    aiMemory,
    updateSettings,
    saveGeminiApiKey,
    removeGeminiApiKey,
    setAiMemoryEnabled,
    removeAiMemoryFact,
    clearAiMemory,
    loadSampleData,
    clearAllData,
    importJsonData,
  } = useVortexStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [apiKeySaving, setApiKeySaving] = useState(false);
  const [apiKeyNotice, setApiKeyNotice] = useState<string | null>(null);

  if (!settingsOpen) return null;

  const t = TRANSLATIONS[settings.language];

  const paletteDescs: Record<BrandPalette, string> = {
    noir: t.settings.paletteNoirDesc,
    nordic: t.settings.paletteNordicDesc,
    swiss: t.settings.paletteSwissDesc,
  };

  const handleExport = () => {
    const payload = JSON.stringify(
      { plans, notes, links, settings, aiMemory },
      null,
      2
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vortexplan-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        importJsonData(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const hasGeminiKey = authUser
    ? authUser.hasGeminiKey
    : Boolean(guestGeminiKey.trim());
  const keyLast4 = authUser
    ? authUser.geminiKeyLast4
    : guestGeminiKey.trim()
    ? guestGeminiKey.trim().slice(-4)
    : null;

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;
    setApiKeySaving(true);
    setApiKeyNotice(null);
    const result = await saveGeminiApiKey(apiKeyInput);
    setApiKeySaving(false);
    if (result.ok) {
      setApiKeyInput("");
      setApiKeyNotice(t.byok.savedNotice);
      setTimeout(() => setApiKeyNotice(null), 3500);
    } else {
      setApiKeyNotice(t.byok.invalidKeyError);
    }
  };

  const handleClear = async () => {
    if (window.confirm(t.settings.confirmClear)) {
      await clearAllData();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto vp-glass-strong rounded-t-3xl sm:rounded-3xl vp-pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--surface-strong)] backdrop-blur-xl">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {t.settings.title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {t.settings.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label={t.actions.close}
            className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* 3 Curated Visual Identity Themes */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Palette className="w-4 h-4 text-[var(--accent)]" />
              <span>{t.settings.paletteSection}</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {t.settings.paletteDesc}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PALETTE_ORDER.map((id, idx) => {
                const meta = BRAND_PALETTES[id];
                const active = settings.palette === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateSettings({ palette: id })}
                    className={`group relative p-3.5 rounded-2xl border text-start transition-all cursor-pointer ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        0{idx + 1}
                      </span>
                      {active && (
                        <span className="w-5 h-5 rounded-full vp-btn-primary flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    {/* 5 Signature Color Swatch Strip */}
                    <div className="flex items-center gap-1 mb-3">
                      {meta.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-7 flex-1 rounded-lg border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {meta.name}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                      {paletteDescs[id]}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Language (only in Settings) & Dark/Light Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <Globe className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.settings.languageSection}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => updateSettings({ language: lang.code })}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      settings.language === lang.code
                        ? "vp-btn-primary border-transparent"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {lang.native}
                  </button>
                ))}
              </div>
            </section>

            <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {settings.theme === "dark" ? (
                  <Moon className="w-4 h-4 text-[var(--accent)]" />
                ) : (
                  <Sun className="w-4 h-4 text-[var(--accent)]" />
                )}
                <span>{t.settings.appearanceSection}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateSettings({ theme: "dark" })}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    settings.theme === "dark"
                      ? "vp-btn-primary border-transparent"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{t.settings.darkMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ theme: "light" })}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    settings.theme === "light"
                      ? "vp-btn-primary border-transparent"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>{t.settings.lightMode}</span>
                </button>
              </div>
            </section>
          </div>

          {/* Vortex Configuration */}
          <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t.settings.vortexSection}
              </h3>
              <span className="text-[11px] font-mono text-[var(--accent)]">
                {t.settings.directionNote}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-[var(--text-primary)]">
                {t.settings.defaultViewMode}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSettings({ vortexMode: "2d" })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    settings.vortexMode === "2d"
                      ? "vp-btn-primary border-transparent"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  <CircleDot className="w-3.5 h-3.5" />
                  <span>{t.vortex.mode2d}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ vortexMode: "3d" })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    settings.vortexMode === "3d"
                      ? "vp-btn-primary border-transparent"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{t.vortex.mode3d}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ vortexMode: "blocks" })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    settings.vortexMode === "blocks"
                      ? "vp-btn-primary border-transparent"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t.vortex.modeBlocks}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {t.settings.vortexDaysLabel}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.settings.vortexDaysDesc}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-xl vp-btn-primary font-mono text-sm font-bold shrink-0">
                  {settings.vortexDays}{" "}
                  {settings.vortexDays === 1 ? t.vortex.dayUnit : t.vortex.daysUnit}
                </span>
              </div>

              <input
                type="range"
                min={1}
                max={30}
                value={settings.vortexDays}
                onChange={(e) =>
                  updateSettings({ vortexDays: Number(e.target.value) })
                }
                style={{ accentColor: "var(--accent)" }}
                className="w-full cursor-pointer"
              />

              <div className="flex flex-wrap gap-1.5">
                {VORTEX_DAY_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateSettings({ vortexDays: d })}
                    className={`px-3 py-1 rounded-lg text-xs font-mono border cursor-pointer ${
                      settings.vortexDays === d
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-bold"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {d} {d === 1 ? t.vortex.dayUnit : t.vortex.daysUnit}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* BYOK Google Gemini API Key (Voice AI) */}
          <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <KeyRound className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.byok.sectionTitle}</span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold ${
                  hasGeminiKey
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-amber-500/15 text-amber-400"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasGeminiKey ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {hasGeminiKey
                  ? `${t.byok.connectedBadge}${keyLast4 ? ` (••••${keyLast4})` : ""}`
                  : t.byok.notSetBadge}
              </span>
            </div>

            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              {t.byok.sectionDesc}
            </p>

            <form onSubmit={handleSaveApiKey} className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={t.byok.inputPlaceholder}
                autoComplete="off"
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                disabled={apiKeySaving || apiKeyInput.trim().length < 15}
                className="px-4 py-2 rounded-xl vp-btn-primary text-xs font-semibold disabled:opacity-45 cursor-pointer shrink-0"
              >
                {t.byok.saveKey}
              </button>
              {hasGeminiKey && (
                <button
                  type="button"
                  onClick={() => removeGeminiApiKey()}
                  className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs font-semibold cursor-pointer shrink-0"
                >
                  {t.byok.removeKey}
                </button>
              )}
            </form>

            {apiKeyNotice && (
              <p className="text-xs font-medium text-emerald-400">
                {apiKeyNotice}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
              <span>{authUser ? t.byok.accountNote : t.byok.guestNote}</span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-medium"
              >
                <span>{t.byok.getFreeKey}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </section>

          {/* Voice AI Memory & Learning Inspector */}
          <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Brain className="w-4 h-4 text-[var(--accent)]" />
                  <span>{t.ai.memorySection}</span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  {t.ai.memoryDesc}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={aiMemory.enabled}
                aria-label={t.ai.memoryEnabled}
                onClick={() => setAiMemoryEnabled(!aiMemory.enabled)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer mt-0.5 ${
                  aiMemory.enabled
                    ? "bg-[var(--accent)]"
                    : "bg-[var(--border-strong)]"
                }`}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                    aiMemory.enabled
                      ? "translate-x-5.5 rtl:-translate-x-5.5"
                      : "translate-x-0.5 rtl:-translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--text-secondary)]">
              <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                {aiMemory.learnedFacts.length} {t.ai.memoryFactsCount}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                {aiMemory.recentHistory.length} {t.ai.memoryHistoryCount}
              </span>
              {(aiMemory.learnedFacts.length > 0 ||
                aiMemory.recentHistory.length > 0) && (
                <button
                  type="button"
                  onClick={clearAiMemory}
                  className="ms-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 font-sans font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{t.ai.memoryClear}</span>
                </button>
              )}
            </div>

            {aiMemory.learnedFacts.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {aiMemory.learnedFacts.map((fact) => (
                  <span
                    key={fact}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)]"
                  >
                    <span>{fact}</span>
                    <button
                      type="button"
                      onClick={() => removeAiMemoryFact(fact)}
                      aria-label={t.actions.delete}
                      className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs italic text-[var(--text-muted)]">
                {t.ai.memoryEmpty}
              </p>
            )}

            <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border)]">
              {t.ai.memoryPrivacyNote}
            </p>
          </section>

          {/* Database & Backup */}
          <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <Database className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.settings.storageSection}</span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  storageMode === "neon"
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-[var(--accent-soft)] text-[var(--accent)]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    storageMode === "neon" ? "bg-emerald-400" : "bg-[var(--accent)]"
                  }`}
                />
                {storageMode === "neon"
                  ? t.settings.storageNeon
                  : t.settings.storageLocal}
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {storageMode === "neon"
                ? t.settings.storageNeonDesc
                : t.settings.storageLocalDesc}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.actions.exportJson}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.actions.importJson}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              <button
                type="button"
                onClick={loadSampleData}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.actions.loadDemo}</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs font-semibold ms-auto cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.actions.clearAll}</span>
              </button>
            </div>
          </section>

          {/* Subtle Creator Credit */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-[var(--text-muted)]">
            <span>
              VortexPlan · {CREATOR_PROFILE.name[settings.language]} ({CREATOR_PROFILE.handle})
            </span>
            {CREATOR_PROFILE.links.website && (
              <a
                href={CREATOR_PROFILE.links.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors"
              >
                <span>{t.landing.websiteBtn}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
