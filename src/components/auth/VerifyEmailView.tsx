"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { EnsoLogo } from "@/components/brand/EnsoLogo";
import { getDirection, TRANSLATIONS } from "@/lib/i18n";
import { useVortexStore } from "@/store/vortexStore";

export function VerifyEmailView() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const { settings } = useVortexStore();
  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  const [state, setState] = useState<"verifying" | "success" | "failed">(
    token ? "verifying" : "failed"
  );

  useEffect(() => {
    const html = document.documentElement;
    html.dir = getDirection(lang);
    html.lang = lang;
    html.setAttribute("data-theme", settings.theme);
    html.setAttribute("data-palette", settings.palette);
  }, [lang, settings.theme, settings.palette]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        if (!active) return;
        if (res.ok) {
          useVortexStore.setState({ hydrated: false });
          setState("success");
        } else {
          setState("failed");
        }
      } catch {
        if (active) setState("failed");
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)] text-[var(--text-primary)] p-4">
      <div className="w-full max-w-md vp-glass-strong rounded-3xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <EnsoLogo size={42} />
        </div>

        {state === "verifying" && (
          <>
            <div className="w-8 h-8 mx-auto rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
            <h1 className="text-lg font-bold">{t.auth.verifyingTitle}</h1>
          </>
        )}

        {state === "success" && (
          <>
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold">{t.auth.verifiedSuccessTitle}</h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {t.auth.verifiedSuccessDesc}
              </p>
            </div>
            <Link
              href="/studio"
              className="w-full h-11 rounded-full vp-btn-primary text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <span>{t.auth.openStudio}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </>
        )}

        {state === "failed" && (
          <>
            <XCircle className="w-12 h-12 text-rose-400 mx-auto" />
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold">{t.auth.verifyFailedTitle}</h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {t.auth.verifyFailedDesc}
              </p>
            </div>
            <Link
              href="/auth"
              className="w-full h-11 rounded-full vp-btn-primary text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <span>{t.auth.signIn}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
