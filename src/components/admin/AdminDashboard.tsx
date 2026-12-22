"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  KeyRound,
  LogOut,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { EnsoLogo } from "@/components/brand/EnsoLogo";
import { getDirection, getLocaleCode, TRANSLATIONS } from "@/lib/i18n";
import { useVortexStore } from "@/store/vortexStore";
import type { AdminUserSummary, AuthUser } from "@/types/vortex";

export function AdminDashboard() {
  const router = useRouter();
  const { settings } = useVortexStore();
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const locale = getLocaleCode(lang);

  const [me, setMe] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [passwordTarget, setPasswordTarget] = useState<AdminUserSummary | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [banTarget, setBanTarget] = useState<AdminUserSummary | null>(null);
  const [banReason, setBanReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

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
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const meData = await meRes.json();
        if (!active) return;
        if (!meData.user) {
          router.replace("/auth");
          return;
        }
        if (meData.user.role !== "admin") {
          router.replace("/studio");
          return;
        }
        setMe(meData.user);

        const listRes = await fetch("/api/admin/users", { cache: "no-store" });
        if (!active) return;
        if (!listRes.ok) {
          router.replace("/studio");
          return;
        }
        const listData = await listRes.json();
        if (!active) return;
        setUsers(Array.isArray(listData.users) ? listData.users : []);
        setLoading(false);
      } catch {
        if (active) router.replace("/studio");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3500);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username && u.username.toLowerCase().includes(q))
    );
  }, [users, query]);

  const stats = useMemo(() => {
    const banned = users.filter((u) => u.isBanned).length;
    return {
      total: users.length,
      active: users.length - banned,
      banned,
    };
  }, [users]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget || newPassword.length < 6) return;
    setBusyId(passwordTarget.id);
    try {
      const res = await fetch(`/api/admin/users/${passwordTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      if (res.ok) {
        showToast(t.admin.passwordUpdated);
        setPasswordTarget(null);
        setNewPassword("");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleBanConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTarget) return;
    setBusyId(banTarget.id);
    try {
      const res = await fetch(`/api/admin/users/${banTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: true, banReason: banReason.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUsers((prev) =>
            prev.map((u) => (u.id === data.user.id ? data.user : u))
          );
        }
        setBanTarget(null);
        setBanReason("");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleUnban = async (user: AdminUserSummary) => {
    setBusyId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: false, banReason: null }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUsers((prev) =>
            prev.map((u) => (u.id === data.user.id ? data.user : u))
          );
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user: AdminUserSummary) => {
    if (!window.confirm(t.admin.confirmDeleteUser)) return;
    setBusyId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)]">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl">
        <div className="max-w-6xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <EnsoLogo size={26} />
              <span className="text-base font-semibold">{t.appName}</span>
            </Link>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-mono font-semibold">
              <Shield className="w-3 h-3" />
              <span>{t.admin.roleAdmin}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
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
              aria-label={t.auth.signOut}
              title={t.auth.signOut}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {t.admin.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t.admin.subtitle}
          </p>
        </div>

        {/* Privacy Guarantee Banner */}
        <div className="vp-glass rounded-2xl p-4 flex items-center gap-3 border-[var(--border-strong)]">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {t.admin.privacyBanner}
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="vp-glass rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-[var(--text-muted)]">
                {t.admin.totalUsers}
              </span>
              <div className="text-2xl font-mono font-bold mt-0.5">
                {stats.total}
              </div>
            </div>
            <Users className="w-5 h-5 text-[var(--accent)]" />
          </div>
          <div className="vp-glass rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-[var(--text-muted)]">
                {t.admin.activeUsers}
              </span>
              <div className="text-2xl font-mono font-bold text-emerald-400 mt-0.5">
                {stats.active}
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="vp-glass rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-[var(--text-muted)]">
                {t.admin.bannedUsers}
              </span>
              <div className="text-2xl font-mono font-bold text-rose-400 mt-0.5">
                {stats.banned}
              </div>
            </div>
            <Ban className="w-5 h-5 text-rose-400" />
          </div>
        </div>

        {toast && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-300">
            {toast}
          </div>
        )}

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.admin.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 rounded-2xl vp-glass text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        {/* Users Table */}
        <div className="vp-glass rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3.5 px-5 text-start">{t.admin.colUser}</th>
                  <th className="py-3.5 px-4 text-start">{t.admin.colRole}</th>
                  <th className="py-3.5 px-4 text-start">{t.admin.colStatus}</th>
                  <th className="py-3.5 px-4 text-start">{t.admin.colJoined}</th>
                  <th className="py-3.5 px-4 text-start">{t.admin.colLastLogin}</th>
                  <th className="py-3.5 px-5 text-end">{t.admin.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-xs">
                {filtered.map((u) => {
                  const isSelf = me?.id === u.id;
                  const isBusy = busyId === u.id;
                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-[var(--surface-subtle)] transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          {u.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={u.avatarUrl}
                              alt={u.name}
                              className="w-8 h-8 rounded-full object-cover shrink-0 border border-[var(--border)]"
                            />
                          ) : (
                            <span className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold flex items-center justify-center shrink-0">
                              {u.name.trim()[0]?.toUpperCase() || "U"}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--text-primary)] truncate">
                              {u.name}
                            </div>
                            <div className="font-mono text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                              <span className="truncate">{u.email}</span>
                              {u.emailVerified && (
                                <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            u.role === "admin"
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {u.role === "admin"
                            ? t.admin.roleAdmin
                            : t.admin.roleUser}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.isBanned ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 text-[10.5px] font-semibold">
                              <Ban className="w-3 h-3" />
                              {t.admin.statusBanned}
                            </span>
                            {u.banReason && (
                              <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                                {u.banReason}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10.5px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            {t.admin.statusActive}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--text-secondary)]">
                        {new Date(u.createdAt).toLocaleDateString(locale, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--text-secondary)]">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleDateString(locale, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : t.admin.never}
                      </td>

                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setPasswordTarget(u);
                              setNewPassword("");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>{t.admin.resetPassword}</span>
                          </button>

                          {!isSelf &&
                            (u.isBanned ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUnban(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{t.admin.unbanUser}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setBanTarget(u);
                                  setBanReason("");
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>{t.admin.banUser}</span>
                              </button>
                            ))}

                          {!isSelf && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(u)}
                              aria-label={t.admin.deleteUser}
                              title={t.admin.deleteUser}
                              className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-xs text-[var(--text-muted)]"
                    >
                      {t.admin.noUsersFound}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Reset Password Modal */}
      {passwordTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setPasswordTarget(null)}
        >
          <form
            onSubmit={handlePasswordSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm vp-glass-strong rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{t.admin.resetPassword}</h3>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {passwordTarget.name} ({passwordTarget.email})
            </p>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.admin.newPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoFocus
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                disabled={newPassword.length < 6}
                className="px-4 py-2 rounded-full vp-btn-primary text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {t.actions.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Ban User Modal */}
      {banTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setBanTarget(null)}
        >
          <form
            onSubmit={handleBanConfirm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm vp-glass-strong rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-400">
                {t.admin.banUser}
              </h3>
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {banTarget.name} ({banTarget.email})
            </p>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.admin.banReasonLabel}
              </label>
              <input
                type="text"
                autoFocus
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder={t.admin.banReasonPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 cursor-pointer"
              >
                {t.admin.banUser}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
