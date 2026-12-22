"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import { EnsoLogo } from "@/components/brand/EnsoLogo";
import { getDirection, TRANSLATIONS } from "@/lib/i18n";
import { useVortexStore } from "@/store/vortexStore";
import type { AuthUser } from "@/types/vortex";

/**
 * Center-crops and compresses any uploaded image to a crisp 256x256 WebP/JPEG data URL
 * (~15-30 KB) so avatars store cleanly inside Neon PostgreSQL with zero external S3/R2 costs!
 */
function compressImageToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed reading image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

        let dataUrl = canvas.toDataURL("image/webp", 0.82);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileView() {
  const router = useRouter();
  const { settings, logout } = useVortexStore();
  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    html.dir = getDirection(lang);
    html.lang = lang;
    html.setAttribute("data-theme", settings.theme);
    html.setAttribute("data-palette", settings.palette);
  }, [lang, settings.theme, settings.palette]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          router.replace("/auth");
          return;
        }
        const data = await res.json();
        if (!active || !data.user) {
          router.replace("/auth");
          return;
        }
        const u = data.user as AuthUser;
        setUser(u);
        setName(u.name);
        setEmail(u.email);
        setBirthdate(u.birthdate || "");
        setAvatarUrl(u.avatarUrl || null);
        setLoading(false);
      } catch {
        if (active) router.replace("/auth");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  // Live seconds-lived counter when birthdate is set
  useEffect(() => {
    if (!birthdate) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [birthdate]);

  const secondsAlive = useMemo(() => {
    if (!birthdate) return null;
    const birthMs = new Date(birthdate).getTime();
    if (Number.isNaN(birthMs)) return null;
    return Math.max(0, Math.floor((nowMs - birthMs) / 1000));
  }, [birthdate, nowMs]);

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setProfileError(null);
    setProfileMessage(null);
    try {
      const compressed = await compressImageToAvatarDataUrl(file);
      setAvatarUrl(compressed);
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: compressed }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        useVortexStore.setState({ authUser: data.user });
        setProfileMessage(t.profile.profileSaved);
      } else {
        setProfileError(data.message || "Failed to upload photo.");
      }
    } catch {
      setProfileError("Could not process image file.");
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarUrl(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: null }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setUser(data.user);
      useVortexStore.setState({ authUser: data.user });
      setProfileMessage(t.profile.profileSaved);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileMessage(null);
    setDevVerifyUrl(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          birthdate: birthdate || null,
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(
          data.error === "EMAIL_EXISTS"
            ? t.auth.emailExists
            : data.message || "Failed to update profile."
        );
      } else if (data.user) {
        setUser(data.user);
        useVortexStore.setState({ authUser: data.user });
        if (data.emailVerificationRequired) {
          setProfileMessage(t.profile.emailChangedVerify);
          if (data.devVerifyUrl) setDevVerifyUrl(data.devVerifyUrl);
        } else {
          setProfileMessage(t.profile.profileSaved);
        }
      }
    } catch {
      setProfileError("Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setProfileMessage(null);
    setDevVerifyUrl(null);
    const res = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, language: lang }),
    });
    const data = await res.json();
    if (res.ok) {
      setProfileMessage(t.auth.verificationResent);
      if (data.devVerifyUrl) setDevVerifyUrl(data.devVerifyUrl);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);

    if (newPassword !== confirmPassword) {
      setPasswordError(t.profile.passwordMismatch);
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(
          data.error === "WRONG_PASSWORD"
            ? t.profile.wrongCurrentPassword
            : data.message || "Failed to change password."
        );
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordMessage(t.profile.passwordChanged);
      }
    } catch {
      setPasswordError("Failed to change password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)]">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
      </div>
    );
  }

  const initial = user.name.trim()[0]?.toUpperCase() || "U";

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] pb-20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl">
        <div className="max-w-4xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/studio" className="flex items-center gap-2">
              <EnsoLogo size={26} />
              <span className="text-base font-semibold">{t.appName}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.auth.adminPanel}</span>
              </Link>
            )}
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-semibold hover:border-[var(--accent)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t.auth.openStudio}</span>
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
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {t.profile.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t.profile.subtitle}
          </p>
        </div>

        {/* 1. Avatar & Identity Card */}
        <section className="vp-glass rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group shrink-0">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={user.name}
                className="w-24 h-24 rounded-full object-cover border-2 border-[var(--accent)] shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 rounded-full vp-btn-primary flex items-center justify-center text-3xl font-bold shadow-lg">
                {initial}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label={t.profile.uploadPhoto}
              className="absolute bottom-0 end-0 w-8 h-8 rounded-full vp-btn-primary border-2 border-[var(--bg-base)] flex items-center justify-center shadow-md cursor-pointer hover:scale-105 transition-transform"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarPick}
              className="hidden"
            />
          </div>

          <div className="flex-1 text-center sm:text-start space-y-2 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-lg font-bold truncate">{user.name}</h2>
              {user.role === "admin" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[10.5px] font-mono font-semibold">
                  <Shield className="w-3 h-3" />
                  {t.admin.roleAdmin}
                </span>
              )}
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10.5px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" />
                  {t.profile.verifiedBadge}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 text-[10.5px] font-semibold cursor-pointer"
                >
                  <span>{t.profile.unverifiedBadge} · {t.auth.resendVerification}</span>
                </button>
              )}
            </div>

            <p className="text-xs font-mono text-[var(--text-muted)]">
              {user.email}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {t.profile.avatarHint}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{t.profile.uploadPhoto}</span>
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.profile.removePhoto}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 2. Personal Details + Birthdate (Life Pulse) */}
        <form
          onSubmit={handleSaveProfile}
          className="vp-glass rounded-3xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <User className="w-4 h-4 text-[var(--accent)]" />
            <span>{t.profile.personalSection}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t.auth.nameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full ps-9 pe-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          </div>

          {/* Birthdate + Live Seconds Lived Counter (Moved here from Settings!) */}
          <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <label className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[var(--accent)]" />
                  <span>{t.profile.birthdateLabel}</span>
                </label>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {t.profile.birthdateDesc}
                </p>
              </div>
              <input
                type="date"
                value={birthdate}
                onChange={(e) => setBirthdate(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)]"
              />
            </div>

            {secondsAlive !== null && (
              <div className="p-3.5 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-strong)] text-center">
                <div className="text-2xl font-mono font-bold text-[var(--accent)]">
                  {secondsAlive.toLocaleString()}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {t.motivation.secondsAlive}
                </div>
              </div>
            )}
          </div>

          {profileError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-medium text-rose-400">
              {profileError}
            </div>
          )}

          {profileMessage && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-300 space-y-2">
              <p>{profileMessage}</p>
              {devVerifyUrl && (
                <Link
                  href={devVerifyUrl.replace(/^https?:\/\/[^/]+/, "")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full vp-btn-primary text-[11px] font-semibold"
                >
                  <span>{t.auth.devVerifyBtn}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-full vp-btn-primary text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {t.profile.saveProfile}
            </button>
          </div>
        </form>

        {/* 3. Change Password Card */}
        <form
          onSubmit={handleChangePassword}
          className="vp-glass rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <KeyRound className="w-4 h-4 text-[var(--accent)]" />
            <span>{t.profile.securitySection}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.profile.currentPassword}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.profile.newPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.profile.confirmPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {passwordError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-medium text-rose-400">
              {passwordError}
            </div>
          )}

          {passwordMessage && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-300">
              {passwordMessage}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
            >
              {t.profile.changePassword}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
