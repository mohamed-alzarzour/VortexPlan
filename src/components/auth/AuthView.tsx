"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Lock,
  Mail,
  MailCheck,
  User,
} from "lucide-react";
import { EnsoLogo } from "@/components/brand/EnsoLogo";
import { getDirection, TRANSLATIONS } from "@/lib/i18n";
import { useVortexStore } from "@/store/vortexStore";
import type { Language } from "@/types/vortex";

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ar", label: "عربي" },
  { code: "tr", label: "TR" },
];

export function AuthView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings, updateSettings } = useVortexStore();

  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Email verification state
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);
  const [unverifiedLoginEmail, setUnverifiedLoginEmail] = useState<string | null>(
    null
  );
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const html = document.documentElement;
    html.dir = getDirection(lang);
    html.lang = lang;
    html.setAttribute("data-theme", settings.theme);
    html.setAttribute("data-palette", settings.palette);
  }, [lang, settings.theme, settings.palette]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((data) => {
        if (data.user) {
          router.replace("/studio");
        }
      })
      .catch(() => {});
  }, [router]);

  const handleResend = async (targetEmail: string) => {
    setResendNotice(null);
    const res = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, language: lang }),
    });
    const data = await res.json();
    if (res.ok) {
      setResendNotice(t.auth.verificationResent);
      if (data.devVerifyUrl) setDevVerifyUrl(data.devVerifyUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setUnverifiedLoginEmail(null);
    setResendNotice(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name: name.trim(), email: email.trim(), password, language: lang }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.error === "ACCOUNT_BANNED") {
          setErrorMsg(
            data.banReason
              ? `${t.auth.bannedError} (${data.banReason})`
              : t.auth.bannedError
          );
        } else if (data.error === "EMAIL_NOT_VERIFIED") {
          setErrorMsg(t.auth.notVerifiedError);
          setUnverifiedLoginEmail(data.email || email.trim());
        } else if (data.error === "INVALID_CREDENTIALS") {
          setErrorMsg(t.auth.invalidCreds);
        } else if (data.error === "EMAIL_EXISTS") {
          setErrorMsg(t.auth.emailExists);
        } else {
          setErrorMsg(data.message || t.auth.invalidCreds);
        }
        setSubmitting(false);
        return;
      }

      if (data.requiresVerification) {
        setPendingVerifyEmail(data.email || email.trim());
        setDevVerifyUrl(data.devVerifyUrl || null);
        setSubmitting(false);
        return;
      }

      useVortexStore.setState({ hydrated: false });
      router.push("/studio");
    } catch {
      setErrorMsg(t.auth.invalidCreds);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-base)] text-[var(--text-primary)] px-4 py-6">
      {/* Top quiet header */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.auth.backHome}</span>
        </Link>

        <div className="flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]">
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
      </div>

      {/* Auth / Verification Card */}
      <div className="flex-1 flex items-center justify-center py-10">
        {pendingVerifyEmail ? (
          <div className="w-full max-w-md vp-glass-strong rounded-3xl p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 flex items-center justify-center">
              <MailCheck className="w-7 h-7 text-[var(--accent)]" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold">{t.auth.checkEmailTitle}</h1>
              <p className="text-xs font-mono text-[var(--accent)]">
                {pendingVerifyEmail}
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed pt-1">
                {t.auth.checkEmailDesc}
              </p>
            </div>

            {devVerifyUrl && (
              <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2.5 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">
                  {t.auth.devVerifyHint}
                </p>
                <Link
                  href={devVerifyUrl.replace(/^https?:\/\/[^/]+/, "")}
                  className="w-full h-10 rounded-full vp-btn-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <span>{t.auth.devVerifyBtn}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {resendNotice && (
              <p className="text-xs font-medium text-emerald-400">
                {resendNotice}
              </p>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleResend(pendingVerifyEmail)}
                className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                {t.auth.resendVerification}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingVerifyEmail(null);
                  setDevVerifyUrl(null);
                  setMode("login");
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {t.auth.signIn}
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md vp-glass-strong rounded-3xl p-7 sm:p-8 space-y-6">
            <div className="flex flex-col items-center text-center gap-3">
              <EnsoLogo size={40} />
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  {mode === "register"
                    ? t.auth.createYourAccount
                    : t.auth.welcomeBack}
                </h1>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {t.auth.authSubtitle}
                </p>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  mode === "login"
                    ? "vp-btn-primary"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t.auth.signIn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  mode === "register"
                    ? "vp-btn-primary"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t.auth.signUp}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    {t.auth.nameLabel}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.auth.namePlaceholder}
                      className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {t.auth.emailLabel}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {t.auth.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholder}
                    className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-medium text-rose-400 space-y-2">
                  <p>{errorMsg}</p>
                  {unverifiedLoginEmail && (
                    <button
                      type="button"
                      onClick={() => handleResend(unverifiedLoginEmail)}
                      className="text-[var(--accent)] underline font-semibold cursor-pointer"
                    >
                      {t.auth.resendVerification}
                    </button>
                  )}
                  {devVerifyUrl && (
                    <div>
                      <Link
                        href={devVerifyUrl.replace(/^https?:\/\/[^/]+/, "")}
                        className="inline-flex items-center gap-1 text-emerald-300 underline font-semibold"
                      >
                        <span>{t.auth.devVerifyBtn}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {resendNotice && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-300">
                  {resendNotice}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full vp-btn-primary text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {mode === "register" ? t.auth.signUp : t.auth.signIn}
                </span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </form>

            <div className="pt-3 border-t border-[var(--border)] space-y-3 text-center">
              <Link
                href="/studio"
                className="w-full h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>{t.auth.continueAsGuest}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setErrorMsg(null);
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                {mode === "login"
                  ? t.auth.switchToSignUp
                  : t.auth.switchToSignIn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
