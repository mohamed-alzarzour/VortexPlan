"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  GanttChart,
  Home,
  LogIn,
  LogOut,
  Mic,
  Moon,
  Plus,
  Settings,
  Shield,
  StickyNote,
  Sun,
  User,
} from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { TRANSLATIONS } from "@/lib/i18n";
import type { MainView } from "@/types/vortex";
import { EnsoLogo } from "@/components/brand/EnsoLogo";

export function HeaderNav() {
  const router = useRouter();
  const {
    activeView,
    setActiveView,
    settings,
    authUser,
    logout,
    updateSettings,
    notes,
    links,
    notesDrawerOpen,
    toggleNotesDrawer,
    aiPanelOpen,
    toggleAiPanel,
    openCreateModal,
    setSettingsOpen,
  } = useVortexStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[settings.language];

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onOutside);
    return () => window.removeEventListener("mousedown", onOutside);
  }, [menuOpen]);

  const navItems: { id: MainView; label: string; icon: React.ReactNode }[] = [
    {
      id: "vortex",
      label: t.nav.vortex,
      icon: <EnsoLogo size={16} />,
    },
    {
      id: "todo",
      label: t.nav.todo,
      icon: <CheckSquare className="w-4 h-4" />,
    },
    {
      id: "calendar",
      label: t.nav.calendar,
      icon: <Calendar className="w-4 h-4" />,
    },
    {
      id: "timeline",
      label: t.nav.timeline,
      icon: <GanttChart className="w-4 h-4" />,
    },
  ];

  const notesLinksCount = notes.length + links.length;
  const userInitial = authUser?.name?.trim()[0]?.toUpperCase() || "U";

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl shrink-0 vp-pt-safe">
      <div className="max-w-[1600px] h-16 mx-auto px-3 sm:px-7 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand — Enso Horizon Spiral */}
        <button
          type="button"
          onClick={() => setActiveView("vortex")}
          className="flex items-center gap-2 cursor-pointer shrink-0 group text-[var(--text-primary)]"
        >
          <EnsoLogo
            size={27}
            className="transition-transform duration-500 group-hover:rotate-12"
          />
          <span className="text-[15.5px] sm:text-[17px] font-semibold tracking-tight">
            {t.appName}
          </span>
        </button>

        {/* Minimal Borderless Center Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`relative px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer rounded-full ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* End Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Voice-First AI Orb Trigger */}
          <button
            type="button"
            onClick={toggleAiPanel}
            aria-pressed={aiPanelOpen}
            title={t.ai.micStart}
            className={`inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-full text-xs font-semibold border transition-all cursor-pointer sm:me-0.5 ${
              aiPanelOpen
                ? "vp-btn-primary border-transparent shadow-sm"
                : "bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]"
            }`}
          >
            <span className="relative flex items-center justify-center">
              <Mic
                className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${
                  aiPanelOpen ? "" : "text-[var(--accent)]"
                }`}
              />
              {aiPanelOpen && (
                <span className="absolute -top-0.5 -end-0.5 w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
              )}
            </span>
            <span className="hidden sm:inline">{t.ai.buttonLabel}</span>
          </button>

          {/* Notes & Links Split-Screen Toggle */}
          <button
            type="button"
            onClick={toggleNotesDrawer}
            aria-pressed={notesDrawerOpen}
            title={t.notesLinks.panelTitle}
            aria-label={t.notesLinks.panelTitle}
            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              notesDrawerOpen
                ? "vp-btn-primary shadow-sm"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <StickyNote className="w-[17px] h-[17px]" />
            {!notesDrawerOpen && notesLinksCount > 0 && (
              <span className="absolute top-1.5 end-1.5 w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              updateSettings({
                theme: settings.theme === "dark" ? "light" : "dark",
              })
            }
            aria-label="Toggle theme"
            className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            {settings.theme === "dark" ? (
              <Sun className="w-[17px] h-[17px]" />
            ) : (
              <Moon className="w-[17px] h-[17px]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t.nav.settings}
            title={t.nav.settings}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <Settings className="w-[17px] h-[17px]" />
          </button>

          <button
            type="button"
            onClick={() => openCreateModal()}
            aria-label={t.actions.newPlan}
            className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3.5 rounded-full vp-btn-primary text-xs font-semibold transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.4]" />
            <span className="hidden lg:inline">{t.actions.newPlan}</span>
          </button>

          {/* Compact Account Menu OR Guest Sign-In Pill */}
          {authUser ? (
            <div className="relative ms-1" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                title={authUser.name}
                className="h-9 ps-1.5 pe-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center gap-2 transition-colors cursor-pointer"
              >
                {authUser.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={authUser.avatarUrl}
                    alt={authUser.name}
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full vp-btn-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                    {userInitial}
                  </span>
                )}
                <span className="hidden xl:inline text-xs font-medium text-[var(--text-primary)] max-w-[90px] truncate">
                  {authUser.name}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute end-0 mt-2 w-56 vp-glass-strong rounded-2xl p-2 shadow-xl z-40 space-y-1">
                  <div className="px-3 py-2 border-b border-[var(--border)]">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {authUser.name}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                      {authUser.email}
                    </div>
                  </div>

                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>{t.auth.profile}</span>
                  </Link>

                  {authUser.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>{t.auth.adminPanel}</span>
                    </Link>
                  )}

                  <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>{t.auth.backHome}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.auth.signOut}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth"
              className="ms-1 inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">{t.auth.signIn}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Bottom Tab Bar with iOS/Android Safe Area */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface-strong)] backdrop-blur-xl px-2 pt-1.5 vp-pb-safe grid grid-cols-4 gap-1">
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-medium cursor-pointer ${
                active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
