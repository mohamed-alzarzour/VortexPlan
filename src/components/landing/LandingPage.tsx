"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Box,
  ExternalLink,
  Globe,
  Layers,
  LayoutGrid,
  LogOut,
  Mic,
  Moon,
  Orbit,
  Shield,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { EnsoLogo } from "@/components/brand/EnsoLogo";
import { CycloneBackdrop2D } from "@/components/vortex/CycloneBackdrop2D";
import { CREATOR_PROFILE } from "@/config/creator";
import { getDirection, TRANSLATIONS } from "@/lib/i18n";
import { useVortexStore } from "@/store/vortexStore";
import type { AuthUser, Language, ThemeMode } from "@/types/vortex";

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ar", label: "عربي" },
  { code: "tr", label: "TR" },
];

type PreviewTab = "vortex" | "blocks" | "voice";

/**
 * Interactive animated Spatial Stage right inside the Hero section
 * so visitors can preview VortexPlan's living spiral, blocks, and Voice AI motion immediately!
 */
function InteractiveHeroShowcase({ lang }: { lang: Language }) {
  const [tab, setTab] = useState<PreviewTab>("vortex");

  useEffect(() => {
    const order: PreviewTab[] = ["vortex", "blocks", "voice"];
    const id = setInterval(() => {
      setTab((cur) => order[(order.indexOf(cur) + 1) % order.length]);
    }, 6500);
    return () => clearInterval(id);
  }, []);

  const labels: Record<PreviewTab, string> = {
    vortex: lang === "ar" ? "دوامة 2D / 3D" : lang === "tr" ? "2D / 3D Girdap" : "2D / 3D Vortex",
    blocks: lang === "ar" ? "برنامج البلوكات" : lang === "tr" ? "Blok Programı" : "Blocks Ribbon",
    voice: lang === "ar" ? "المساعد الصوتي" : lang === "tr" ? "Sesli AI" : "Voice AI Orb",
  };

  return (
    <div className="relative vp-glass-strong rounded-[28px] p-5 sm:p-6 shadow-2xl border border-[var(--border-strong)] overflow-hidden">
      {/* Subtle Ambient Corner Glow */}
      <div
        className="pointer-events-none absolute -top-24 -end-24 w-64 h-64 rounded-full blur-3xl opacity-25"
        style={{ background: "var(--accent)" }}
      />

      {/* Interactive Mode Switcher Header */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
        <div className="hidden sm:flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] mx-auto sm:mx-0 max-w-full overflow-x-auto">
          {(["vortex", "blocks", "voice"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-2.5 sm:px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                tab === key
                  ? "vp-btn-primary font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {labels[key]}
            </button>
          ))}
        </div>
      </div>

      {/* Live Visual Stage */}
      <div className="relative z-10 h-[270px] sm:h-[290px] flex items-center justify-center pt-3">
        {tab === "vortex" && (
          <div className="relative w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 320 260" className="w-full max-w-[320px] h-full overflow-visible">
              <defs>
                <filter id="lp-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3.5" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Gently rotating spiral rings */}
              <g className="origin-center animate-[spin_46s_linear_infinite]" style={{ transformOrigin: "160px 130px" }}>
                <circle cx="160" cy="130" r="108" fill="none" stroke="var(--border-strong)" strokeWidth="1.2" strokeDasharray="3 6" />
                <circle cx="160" cy="130" r="78" fill="none" stroke="var(--border-strong)" strokeWidth="1.2" strokeOpacity="0.7" />
                <circle cx="160" cy="130" r="48" fill="none" stroke="var(--border-strong)" strokeWidth="1.1" strokeOpacity="0.55" />

                {/* Glowing scheduled plan arcs */}
                <path
                  d="M 160 22 A 108 108 0 0 1 258 84"
                  fill="none"
                  stroke="#FF4D2D"
                  strokeWidth="7"
                  strokeLinecap="round"
                  filter="url(#lp-glow)"
                />
                <path
                  d="M 232 158 A 78 78 0 0 1 112 192"
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  filter="url(#lp-glow)"
                />
                {/* Parallel multitask split arc */}
                <path
                  d="M 222 154 A 68 68 0 0 1 124 182"
                  fill="none"
                  stroke="#E59A3D"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  opacity="0.92"
                />
                <path
                  d="M 118 106 A 48 48 0 0 1 186 90"
                  fill="none"
                  stroke="#2F6BFF"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  filter="url(#lp-glow)"
                />

                {/* Reminder pinpoint cut */}
                <line x1="230" y1="126" x2="246" y2="126" stroke="#A855F7" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="238" cy="126" r="4.2" fill="#A855F7" stroke="var(--bg-base)" strokeWidth="1.5" />
              </g>

              {/* Calm Future Eye */}
              <circle cx="160" cy="130" r="18" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.2" />
              <text x="160" y="133" textAnchor="middle" fill="var(--text-primary)" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="600">
                FUTURE
              </text>
            </svg>

            {/* Floating Live HUD Badges */}
            <div className="absolute top-3 start-2 px-3 py-1.5 rounded-full vp-glass text-[10.5px] font-mono flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <span>NOW · 09:00</span>
            </div>
            <div className="absolute bottom-3 end-2 px-3 py-1.5 rounded-full vp-glass text-[10.5px] font-mono flex items-center gap-1.5 text-amber-400 shadow-md">
              <Layers className="w-3 h-3" />
              <span>Parallel · 2 Lanes</span>
            </div>
            <div className="absolute bottom-3 start-2 px-2.5 py-1.5 rounded-full vp-glass text-[10.5px] font-mono flex items-center gap-1.5 text-violet-400 shadow-md">
              <Bell className="w-3 h-3" />
              <span>17:00 Pin</span>
            </div>
          </div>
        )}

        {tab === "blocks" && (
          <div className="w-full max-w-md space-y-4 px-2" dir="ltr">
            {[
              { label: "AM", blocks: [
                { left: "16%", width: "22%", color: "#2F6BFF", title: "Deep Architecture" },
                { left: "54%", width: "20%", color: "#E59A3D", title: "Client Sync" },
              ], pin: "82%" },
              { label: "PM", blocks: [
                { left: "8%", width: "26%", color: "#FF4D2D", title: "Build Sprint" },
                { left: "46%", width: "16%", color: "#2DD4BF", title: "Gym" },
                { left: "78%", width: "22%", color: "#8B5CF6", title: "Sleep → Next AM" },
              ], pin: "66%" },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] ps-8">
                  <span>{row.label === "AM" ? "00:00" : "12:00"}</span>
                  <span>{row.label === "AM" ? "06:00" : "18:00"}</span>
                  <span>{row.label === "AM" ? "12:00" : "00:00"}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-6 text-right text-[11px] font-mono font-bold text-[var(--text-secondary)]">
                    {row.label}
                  </span>
                  <div className="relative flex-1 h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] overflow-hidden">
                    <div className="grid grid-cols-12 h-full w-full opacity-35">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="border-r border-[var(--border)]" />
                      ))}
                    </div>
                    {row.blocks.map((b) => (
                      <div
                        key={b.title}
                        style={{ left: b.left, width: b.width, backgroundColor: `${b.color}CC`, borderLeft: `3px solid ${b.color}` }}
                        className="absolute inset-y-0 px-2 flex items-center text-[10px] font-semibold text-white truncate"
                      >
                        {b.title}
                      </div>
                    ))}
                    <div style={{ left: row.pin }} className="absolute inset-y-0 w-[2.5px] bg-violet-400 shadow-[0_0_8px_#a855f7]" />
                  </div>
                </div>
              </div>
            ))}
            <div className="text-center text-[11px] font-mono text-[var(--text-muted)] pt-1">
              30m continuous drag · crosses AM → PM → Midnight seamlessly
            </div>
          </div>
        )}

        {tab === "voice" && (
          <div className="flex flex-col items-center justify-center gap-4 text-center px-3">
            {/* Animated Pulsing Voice Vortex Orb */}
            <div className="relative w-28 h-28 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full border border-[var(--accent)]/40 animate-ping" />
              <span className="absolute inset-2 rounded-full border border-[var(--accent)]/60 animate-[spin_10s_linear_infinite]" />
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-white shadow-xl"
                style={{
                  background: "radial-gradient(circle at 30% 30%, #ffffff55, var(--accent) 55%, #1e1b4b)",
                }}
              >
                <Mic className="w-7 h-7" />
              </div>
            </div>

            <div className="space-y-1.5 max-w-sm">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                {lang === "ar"
                  ? "«هل تحب أسجل المحاضرة كتذكير فقط على الساعة 10، ولا فترة زمنية محددة؟»"
                  : lang === "tr"
                  ? "“Saat 10:00 dersini yalnızca hatırlatıcı pini olarak mı, yoksa belirli bir zaman bloğu olarak mı ekleyeyim?”"
                  : "“Should I add your 10:00 lecture as a quick reminder pin, or a time block with an end time?”"}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {(lang === "ar"
                  ? ["تذكير فقط", "ساعة واحدة", "ساعتين"]
                  : lang === "tr"
                  ? ["Yalnızca Hatırlatıcı", "1 Saat", "2 Saat"]
                  : ["Reminder Pin", "1 Hour", "2 Hours"]
                ).map((chip) => (
                  <span
                    key={chip}
                    className="px-3 py-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-strong)] text-[10.5px] font-medium text-[var(--text-secondary)]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function LandingPage() {
  const { settings, updateSettings, logout } = useVortexStore();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const lang: Language = settings.language;
  const theme: ThemeMode = settings.theme;
  const palette = settings.palette;
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const html = document.documentElement;
    html.dir = getDirection(lang);
    html.lang = lang;
    html.setAttribute("data-theme", theme);
    html.setAttribute("data-palette", palette);
  }, [lang, theme, palette]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((data) => {
        if (active) {
          setUser(data.user ?? null);
          setCheckingAuth(false);
        }
      })
      .catch(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setUser(null);
  };

  const features = [
    {
      num: "01",
      icon: <Orbit className="w-5 h-5 text-[var(--accent)]" />,
      title: t.landing.f1Title,
      desc: t.landing.f1Desc,
    },
    {
      num: "02",
      icon: <LayoutGrid className="w-5 h-5 text-[var(--accent)]" />,
      title: t.landing.f2Title,
      desc: t.landing.f2Desc,
    },
    {
      num: "03",
      icon: <Mic className="w-5 h-5 text-[var(--accent)]" />,
      title: t.landing.f3Title,
      desc: t.landing.f3Desc,
    },
    {
      num: "04",
      icon: <Layers className="w-5 h-5 text-[var(--accent)]" />,
      title: t.landing.f4Title,
      desc: t.landing.f4Desc,
    },
  ];

  const creatorName = CREATOR_PROFILE.name[lang];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-base)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Top Floating Editorial Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl vp-pt-safe">
        <div className="max-w-6xl h-16 mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <EnsoLogo
              size={27}
              className="transition-transform duration-500 group-hover:rotate-12"
            />
            <span className="text-[15.5px] sm:text-[17px] font-semibold tracking-tight">
              {t.appName}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
            <a
              href="#features"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {t.landing.featuresNav}
            </a>
            <a
              href="#about"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {t.landing.aboutNav}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Compact 1-tap Language Switcher on Mobile */}
            <button
              type="button"
              onClick={() => {
                const order: Language[] = ["en", "ar", "tr"];
                const next = order[(order.indexOf(lang) + 1) % order.length];
                updateSettings({ language: next });
              }}
              aria-label="Switch language"
              className="sm:hidden h-8 px-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {lang === "ar" ? "عربي" : lang.toUpperCase()}
            </button>

            {/* Full Language Pill on Tablet/Desktop */}
            <div className="hidden sm:flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => updateSettings({ language: opt.code })}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    lang === opt.code
                      ? "bg-[var(--text-primary)] text-[var(--bg-base)] font-semibold"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: theme === "dark" ? "light" : "dark" })
              }
              aria-label="Toggle theme"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {!checkingAuth &&
              (user ? (
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/profile"
                    title={t.auth.profile}
                    className="w-9 h-9 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-center overflow-hidden transition-colors"
                  >
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-4 h-4 text-[var(--text-secondary)]" />
                    )}
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)] transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t.auth.adminPanel}</span>
                    </Link>
                  )}
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full vp-btn-primary text-xs font-semibold transition-all"
                  >
                    <span>{t.auth.openStudio}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title={t.auth.signOut}
                    aria-label={t.auth.signOut}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <Link
                    href="/auth"
                    className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-full text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    {t.auth.signIn}
                  </Link>
                  <Link
                    href="/auth?mode=register"
                    className="inline-flex items-center gap-1 sm:gap-1.5 h-8 sm:h-9 px-3 sm:px-4 rounded-full vp-btn-primary text-[11.5px] sm:text-xs font-semibold transition-all whitespace-nowrap"
                  >
                    <span>{t.auth.signIn}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              ))}
          </div>
        </div>
      </header>

      {/* HERO SECTION: Architectural Split + Real Living Cyclone Backdrop + Interactive Stage */}
      <section className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6">
        <div className="absolute inset-0 opacity-40 pointer-events-none">
          <CycloneBackdrop2D
            theme={theme}
            palette={palette}
            zoom={1}
            pan={{ x: 0, y: 0 }}
          />
        </div>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              theme === "dark"
                ? "radial-gradient(circle at 50% 42%, rgba(11,11,13,0.22) 0%, var(--bg-base) 76%)"
                : "radial-gradient(circle at 50% 42%, rgba(246,245,242,0.32) 0%, var(--bg-base) 76%)",
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-start">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full vp-glass text-xs font-mono text-[var(--text-secondary)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t.landing.heroBadge}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-tight leading-[1.1]">
              {t.landing.heroTitle}
              <span className="block text-[var(--accent)] mt-1.5">
                {t.landing.heroTitleAccent}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl mx-auto lg:mx-0">
              {t.landing.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              {user ? (
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 h-12 px-7 rounded-full vp-btn-primary text-sm font-semibold shadow-lg transition-transform hover:scale-[1.03]"
                >
                  <span>{t.auth.openStudio}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth?mode=register"
                    className="inline-flex items-center gap-2 h-12 px-7 rounded-full vp-btn-primary text-sm font-semibold shadow-lg transition-transform hover:scale-[1.03]"
                  >
                    <span>{t.landing.ctaPrimary}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </Link>
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 h-12 px-6 rounded-full vp-glass-strong text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-all hover:-translate-y-0.5"
                  >
                    <span>{t.landing.ctaGuest}</span>
                  </Link>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>2D / 3D / Blocks</span>
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Gemini Voice AI</span>
              </span>
              <span>·</span>
              <span>EN / AR / TR</span>
            </div>
          </div>

          {/* Interactive Spatial Motion Preview */}
          <div className="lg:col-span-6">
            <InteractiveHeroShowcase lang={lang} />
          </div>
        </div>
      </section>

      {/* CAPABILITIES SHOWCASE */}
      <section
        id="features"
        className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-20 space-y-10"
      >
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[var(--accent)]">
            {t.landing.featuresNav}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {t.landing.featuresTitle}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {t.landing.featuresSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((feat) => (
            <div
              key={feat.num}
              className="group vp-glass rounded-3xl p-6 space-y-3.5 hover:border-[var(--accent)]/60 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center group-hover:scale-105 transition-transform">
                  {feat.icon}
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  {feat.num}
                </span>
              </div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {feat.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT THE ARCHITECT (Real profile sourced from moha5o.me) */}
      <section
        id="about"
        className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-16 pb-24"
      >
        <div className="relative vp-glass rounded-[32px] p-7 sm:p-10 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div
            className="pointer-events-none absolute -bottom-28 -start-28 w-72 h-72 rounded-full blur-3xl opacity-20"
            style={{ background: "var(--accent)" }}
          />

          <div className="relative z-10 lg:col-span-4 flex flex-col items-start gap-4">
            <a
              href={CREATOR_PROFILE.links.website}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={creatorName}
              className="group inline-flex items-center justify-center transition-transform duration-300 hover:scale-105"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  theme === "dark"
                    ? "/brand/MP_LOGO_Light.svg"
                    : "/brand/MP_LOGO_Dark.svg"
                }
                alt={creatorName}
                className="w-20 h-20 object-contain select-none"
              />
            </a>
            <div>
              <span className="text-[10.5px] font-mono uppercase tracking-widest text-[var(--accent)]">
                {t.landing.aboutTag}
              </span>
              <h2 className="text-2xl font-bold mt-1">{creatorName}</h2>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                {CREATOR_PROFILE.handle} · moha5o.me
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {CREATOR_PROFILE.focusTags[lang].map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-[10.5px] font-mono text-[var(--text-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="relative z-10 lg:col-span-8 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {CREATOR_PROFILE.role[lang]}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-2">
                {CREATOR_PROFILE.bio[lang]}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={CREATOR_PROFILE.links.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full vp-btn-primary text-xs font-semibold transition-transform hover:scale-[1.03]"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{t.landing.websiteBtn}</span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>
              <a
                href={CREATOR_PROFILE.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
              >
                <span>GitHub</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
              <a
                href={CREATOR_PROFILE.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
              <a
                href={CREATOR_PROFILE.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
              >
                <span>{t.landing.contactBtn}</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="mt-auto border-t border-[var(--border)] py-7 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <EnsoLogo size={20} />
            <span className="font-semibold text-[var(--text-primary)]">
              {t.appName}
            </span>
            <span>·</span>
            <a
              href={CREATOR_PROFILE.links.website}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--accent)] transition-colors"
            >
              {creatorName}
            </a>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/studio"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {t.auth.openStudio}
            </Link>
            <Link
              href="/auth"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {t.auth.signIn}
            </Link>
            <a
              href="#about"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {t.landing.aboutNav}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
