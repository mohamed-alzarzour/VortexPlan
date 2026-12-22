"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Brain,
  Check,
  Clock,
  ExternalLink,
  HelpCircle,
  KeyRound,
  Keyboard,
  Mic,
  RotateCcw,
  Send,
  Settings,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { findConflicts } from "@/lib/conflictDetector";
import { getLocaleCode, TRANSLATIONS } from "@/lib/i18n";
import { BRAND_PALETTES, isPlanReminder, type Plan } from "@/types/vortex";
import type { SessionTurn, VoiceAiPlanResponse } from "@/app/api/ai-plan/route";

type OrbPhase =
  | "idle"
  | "listening"
  | "processing"
  | "asking"
  | "result"
  | "error";

interface ActionSummary {
  transcript?: string;
  reply: string;
  createdPlans: { plan: Plan; hasConflict: boolean }[];
  createdNoteIds: string[];
  createdLinkIds: string[];
  updatedCount: number;
  deletedCount: number;
  updatedNotesCount: number;
  updatedLinksCount: number;
  settingsChanged: boolean;
  savedMemories: string[];
  undone: boolean;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const str = String(reader.result || "");
      const idx = str.indexOf(",");
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function buildLocalIsoWithOffset(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const tzAhead = -now.getTimezoneOffset();
  const tzSign = tzAhead >= 0 ? "+" : "-";
  const tzAbs = Math.abs(tzAhead);
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
    now.getSeconds()
  )}${tzSign}${pad(Math.floor(tzAbs / 60))}:${pad(tzAbs % 60)}`;
}

/**
 * Living 60fps Audio-Reactive Swirling Voice Vortex Orb Canvas.
 * Adapts color & cadence dynamically across listening, thinking, asking a follow-up question,
 * result confirmation, and error states.
 */
function VoiceVortexOrbCanvas({
  phase,
  analyserRef,
  accentHex,
  secondaryHex,
}: {
  phase: OrbPhase;
  analyserRef: React.RefObject<AnalyserNode | null>;
  accentHex: string;
  secondaryHex: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(phase);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 250;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const freqData = new Uint8Array(64);
    let rafId = 0;
    let smoothedEnergy = 0;
    const startMs = performance.now();

    const draw = () => {
      const t = (performance.now() - startMs) * 0.001;
      const curPhase = phaseRef.current;

      let rawEnergy = 0;
      if (curPhase === "listening" && analyserRef.current) {
        analyserRef.current.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 1; i < 28; i++) sum += freqData[i];
        rawEnergy = Math.min(1, sum / (27 * 135));
      } else if (curPhase === "processing") {
        rawEnergy = 0.36 + Math.sin(t * 4.6) * 0.14;
      } else if (curPhase === "asking") {
        rawEnergy = 0.24 + Math.sin(t * 2.8) * 0.1;
      } else if (curPhase === "result") {
        rawEnergy = 0.12 + Math.sin(t * 1.8) * 0.04;
      } else {
        rawEnergy = 0.08 + Math.sin(t * 1.4) * 0.03;
      }

      smoothedEnergy += (rawEnergy - smoothedEnergy) * 0.16;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      const activePrimary =
        curPhase === "error"
          ? "#f43f5e"
          : curPhase === "asking"
          ? "#f59e0b"
          : curPhase === "result"
          ? "#10b981"
          : accentHex;
      const activeSecondary =
        curPhase === "error"
          ? "#fb7185"
          : curPhase === "asking"
          ? "#38bdf8"
          : curPhase === "result"
          ? accentHex
          : secondaryHex;

      // Ambient atmospheric glow responding to voice volume
      const glowRadius = 66 + smoothedEnergy * 50;
      const bgGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, glowRadius);
      bgGrad.addColorStop(0, `${activePrimary}55`);
      bgGrad.addColorStop(0.55, `${activeSecondary}24`);
      bgGrad.addColorStop(1, "transparent");
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // 5 swirling harmonic vortex rings undulating with microphone frequencies
      const ringCount = 5;
      const spinMult =
        curPhase === "processing"
          ? 2.4
          : curPhase === "asking"
          ? 1.4
          : curPhase === "listening"
          ? 1.15
          : 0.45;

      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        const baseR = 42 + rIdx * 10.5 + smoothedEnergy * (10 + rIdx * 5.2);
        const phaseOffset = rIdx * 1.15;
        const speed = (rIdx % 2 === 0 ? 1 : -1) * (0.55 + rIdx * 0.18) * spinMult;

        ctx.beginPath();
        const pts = 96;
        for (let i = 0; i <= pts; i++) {
          const a = (i / pts) * Math.PI * 2;
          const freqBin =
            curPhase === "listening" && analyserRef.current
              ? freqData[(i * 2 + rIdx * 5) % 40] / 255
              : 0;

          const wave1 = Math.sin(
            a * (3 + (rIdx % 3)) + t * speed * 2.2 + phaseOffset
          );
          const wave2 = Math.cos(a * 5 - t * speed * 1.6);
          const amp = 2.4 + smoothedEnergy * 10.5 + freqBin * 11.5;
          const rad = baseR + (wave1 * 0.65 + wave2 * 0.35) * amp;

          const x = cx + Math.cos(a + t * speed * 0.25) * rad;
          const y = cy + Math.sin(a + t * speed * 0.25) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        const alpha = (0.55 - rIdx * 0.08) * (0.65 + smoothedEnergy * 0.6);
        ctx.strokeStyle =
          rIdx % 2 === 0
            ? `${activePrimary}${Math.round(Math.min(1, alpha) * 255)
                .toString(16)
                .padStart(2, "0")}`
            : `${activeSecondary}${Math.round(Math.min(1, alpha * 0.85) * 255)
                .toString(16)
                .padStart(2, "0")}`;
        ctx.lineWidth = rIdx === 0 ? 2.2 : 1.3;
        ctx.stroke();
      }

      // Luminous inner vortex core orb
      const coreR = 36 + smoothedEnergy * 7;
      const coreGrad = ctx.createRadialGradient(
        cx - 10,
        cy - 10,
        4,
        cx,
        cy,
        coreR
      );
      coreGrad.addColorStop(0, "#ffffff");
      coreGrad.addColorStop(0.28, activePrimary);
      coreGrad.addColorStop(0.85, activeSecondary);
      coreGrad.addColorStop(1, `${activePrimary}00`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [analyserRef, accentHex, secondaryHex]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 250, height: 250 }}
      className="pointer-events-none select-none"
    />
  );
}

export function AiPlannerPanel() {
  const {
    aiPanelOpen,
    setAiPanelOpen,
    setSettingsOpen,
    authUser,
    guestGeminiKey,
    activeView,
    setActiveView,
    notesDrawerOpen,
    setNotesDrawerOpen,
    plans,
    notes,
    links,
    settings,
    aiMemory,
    addPlan,
    updatePlan,
    deletePlan,
    addNote,
    updateNote,
    deleteNote,
    addLink,
    updateLink,
    deleteLink,
    updateSettings,
    recordAiInteraction,
    applyAiMemoryPatch,
    openEditModal,
  } = useVortexStore();

  const hasGeminiKey = authUser
    ? authUser.hasGeminiKey
    : Boolean(guestGeminiKey.trim());

  const t = TRANSLATIONS[settings.language];
  const locale = getLocaleCode(settings.language);
  const meta = BRAND_PALETTES[settings.palette];
  const isDark = settings.theme === "dark";
  const accentHex = isDark ? meta.accentDark : meta.accentLight;
  const secondaryHex = isDark ? meta.secondaryDark : meta.secondaryLight;

  const [phase, setPhase] = useState<OrbPhase>("idle");
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<ActionSummary | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textInput, setTextInput] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const autoListenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionTurnsRef = useRef<SessionTurn[]>([]);
  const startRecordingRef = useRef<
    ((keepQuestion?: boolean, isAutoStart?: boolean) => Promise<void>) | null
  >(null);

  const clearAutoListenTimer = useCallback(() => {
    if (autoListenTimerRef.current) {
      clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  }, []);

  const cleanupAudio = useCallback(() => {
    clearAutoListenTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }

    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  }, [clearAutoListenTimer]);

  const speakText = useCallback(
    (text: string, onDone?: () => void) => {
      if (
        !speakReplies ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        onDone?.();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        // Detect Arabic/Turkish dynamically if user spoke a different language than UI
        if (/[\u0600-\u06FF]/.test(text)) {
          utter.lang = "ar-SA";
        } else if (/[ğüşöçıİĞÜŞÖÇ]/.test(text)) {
          utter.lang = "tr-TR";
        } else {
          utter.lang = locale;
        }
        utter.rate = 1.05;
        let finished = false;
        const finishOnce = () => {
          if (finished) return;
          finished = true;
          onDone?.();
        };
        utter.onend = finishOnce;
        utter.onerror = finishOnce;
        window.speechSynthesis.speak(utter);
      } catch {
        onDone?.();
      }
    },
    [speakReplies, locale]
  );

  const sendToAi = useCallback(
    async (payload: {
      audioBase64?: string;
      audioMimeType?: string;
      prompt?: string;
    }) => {
      clearAutoListenTimer();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setPhase("processing");
      setErrorMsg(null);
      setQuickReplies([]);

      try {
        const now = new Date();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (!authUser && guestGeminiKey.trim()) {
          headers["x-gemini-api-key"] = guestGeminiKey.trim();
        }
        const res = await fetch("/api/ai-plan", {
          method: "POST",
          headers,
          body: JSON.stringify({
            ...payload,
            language: settings.language,
            nowIso: now.toISOString(),
            localIsoWithOffset: buildLocalIsoWithOffset(now),
            timezoneOffsetMin: now.getTimezoneOffset(),
            existingPlans: plans,
            existingNotes: notes,
            existingLinks: links,
            appContext: {
              vortexDays: settings.vortexDays,
              vortexMode: settings.vortexMode,
              theme: settings.theme,
              palette: settings.palette,
              activeView,
              notesDrawerOpen,
            },
            learnedFacts: aiMemory.enabled ? aiMemory.learnedFacts : [],
            recentHistory: aiMemory.enabled ? aiMemory.recentHistory : [],
            sessionTurns: sessionTurnsRef.current,
          }),
        });

        if (res.status === 402 || res.status === 401) {
          setPhase("error");
          setErrorMsg(
            res.status === 401 ? t.byok.invalidKeyError : t.byok.overlayDesc
          );
          return;
        }
        if (!res.ok) throw new Error("AI request failed");
        const data: VoiceAiPlanResponse = await res.json();

        const userText = data.transcript || payload.prompt || "";
        if (userText) {
          setLastTranscript(userText);
          const nextUserTurn: SessionTurn = { role: "user", text: userText };
          sessionTurnsRef.current = [...sessionTurnsRef.current, nextUserTurn].slice(-12);
        }
        if (data.reply) {
          const nextAiTurn: SessionTurn = { role: "assistant", text: data.reply };
          sessionTurnsRef.current = [...sessionTurnsRef.current, nextAiTurn].slice(-12);
        }

        // Persist any new habits/preferences Gemini noticed
        const savedMemories = data.memoriesToSave ?? [];
        if (savedMemories.length > 0 || (data.memoriesToForget?.length ?? 0) > 0) {
          applyAiMemoryPatch(savedMemories, data.memoriesToForget ?? []);
        }

        // INTERACTIVE VOICE CLARIFICATION: Gemini wants to ask a quick question before finalizing!
        const hasAnyMutation =
          (data.plansToCreate?.length ?? 0) > 0 ||
          (data.plansToUpdate?.length ?? 0) > 0 ||
          (data.planIdsToComplete?.length ?? 0) > 0 ||
          (data.planIdsToDelete?.length ?? 0) > 0 ||
          (data.notesToCreate?.length ?? 0) > 0 ||
          (data.notesToUpdate?.length ?? 0) > 0 ||
          (data.noteIdsToDelete?.length ?? 0) > 0 ||
          (data.linksToCreate?.length ?? 0) > 0 ||
          (data.linksToUpdate?.length ?? 0) > 0 ||
          (data.linkIdsToDelete?.length ?? 0) > 0 ||
          Boolean(data.settingsUpdate) ||
          Boolean(data.uiActions);

        if (data.needsClarification && !hasAnyMutation) {
          setActiveQuestion(data.reply);
          setQuickReplies(data.quickReplies ?? []);
          setSummary(null);
          setPhase("asking");

          // Speak the question, then smoothly open the microphone so the user can answer hands-free!
          speakText(data.reply, () => {
            if (cancelledRef.current) return;
            autoListenTimerRef.current = setTimeout(() => {
              if (!cancelledRef.current && startRecordingRef.current) {
                void startRecordingRef.current(true, true);
              }
            }, 350);
          });
          return;
        }

        // FINAL EXECUTION: Apply created/updated/deleted plans, reminders, notes, and links
        setActiveQuestion(null);
        setQuickReplies([]);

        const createdPlans: { plan: Plan; hasConflict: boolean }[] = [];
        const createdNoteIds: string[] = [];
        const createdLinkIds: string[] = [];
        const runningPlans = [...plans];

        for (const proposed of data.plansToCreate || []) {
          const isRem = Boolean(proposed.isReminder);
          let hasConflict = false;
          if (!isRem && proposed.startTime && proposed.endTime) {
            hasConflict =
              findConflicts(
                new Date(proposed.startTime),
                new Date(proposed.endTime),
                runningPlans
              ).length > 0;
          }

          const saved = await addPlan({
            title: proposed.title,
            description: proposed.description,
            startTime: proposed.startTime,
            endTime: isRem ? proposed.startTime : proposed.endTime,
            isReminder: isRem,
            color: proposed.color,
            category: proposed.category,
            priority: proposed.priority,
            status: "pending",
            allowOverlap: !isRem && (hasConflict || Boolean(proposed.allowOverlap)),
          });
          runningPlans.push(saved);
          createdPlans.push({ plan: saved, hasConflict });
        }

        let updatedCount = 0;
        for (const upd of data.plansToUpdate || []) {
          const { id, ...patch } = upd;
          await updatePlan(id, patch);
          updatedCount++;
        }

        for (const compId of data.planIdsToComplete || []) {
          await updatePlan(compId, {
            status: "completed",
            completedAt: new Date().toISOString(),
          });
          updatedCount++;
        }

        let deletedCount = 0;
        for (const delId of data.planIdsToDelete || []) {
          await deletePlan(delId);
          deletedCount++;
        }

        for (const n of data.notesToCreate || []) {
          const savedNote = await addNote(n.content);
          if (savedNote) createdNoteIds.push(savedNote.id);
        }

        let updatedNotesCount = 0;
        for (const nu of data.notesToUpdate || []) {
          await updateNote(nu.id, { content: nu.content });
          updatedNotesCount++;
        }
        for (const nDelId of data.noteIdsToDelete || []) {
          await deleteNote(nDelId);
          deletedCount++;
        }

        for (const l of data.linksToCreate || []) {
          const savedLink = await addLink(l.title, l.url);
          if (savedLink) createdLinkIds.push(savedLink.id);
        }

        let updatedLinksCount = 0;
        for (const lu of data.linksToUpdate || []) {
          const { id, ...patch } = lu;
          await updateLink(id, patch);
          updatedLinksCount++;
        }
        for (const lDelId of data.linkIdsToDelete || []) {
          await deleteLink(lDelId);
          deletedCount++;
        }

        let settingsChanged = false;
        if (data.settingsUpdate && Object.keys(data.settingsUpdate).length > 0) {
          await updateSettings(data.settingsUpdate);
          settingsChanged = true;
        }

        if (data.uiActions?.activeView) {
          setActiveView(data.uiActions.activeView);
          settingsChanged = true;
        }
        if (typeof data.uiActions?.notesDrawerOpen === "boolean") {
          setNotesDrawerOpen(data.uiActions.notesDrawerOpen);
          settingsChanged = true;
        }

        // Save compact summary into persistent local Voice AI history
        const summaryParts: string[] = [];
        const remCount = createdPlans.filter((x) => isPlanReminder(x.plan)).length;
        const blockCount = createdPlans.length - remCount;
        if (blockCount > 0) summaryParts.push(`+${blockCount} plan`);
        if (remCount > 0) summaryParts.push(`+${remCount} reminder`);
        if (updatedCount > 0) summaryParts.push(`~${updatedCount} updated`);
        if (deletedCount > 0) summaryParts.push(`-${deletedCount} deleted`);
        if (createdNoteIds.length > 0)
          summaryParts.push(`+${createdNoteIds.length} note`);
        if (updatedNotesCount > 0)
          summaryParts.push(`~${updatedNotesCount} note`);
        if (createdLinkIds.length > 0)
          summaryParts.push(`+${createdLinkIds.length} link`);
        if (updatedLinksCount > 0)
          summaryParts.push(`~${updatedLinksCount} link`);
        if (settingsChanged) summaryParts.push("settings/ui");

        if (userText || summaryParts.length > 0) {
          recordAiInteraction({
            transcript: userText,
            reply: data.reply,
            actionSummary: summaryParts.join(", ") || "Q&A",
          });
        }

        setSummary({
          transcript: data.transcript,
          reply: data.reply,
          createdPlans,
          createdNoteIds,
          createdLinkIds,
          updatedCount,
          deletedCount,
          updatedNotesCount,
          updatedLinksCount,
          settingsChanged,
          savedMemories,
          undone: false,
        });
        setPhase("result");
        speakText(data.reply);
      } catch {
        setPhase("error");
        setErrorMsg(t.ai.networkError);
      }
    },
    [
      clearAutoListenTimer,
      settings.language,
      settings.vortexDays,
      settings.vortexMode,
      settings.theme,
      settings.palette,
      activeView,
      notesDrawerOpen,
      plans,
      notes,
      links,
      aiMemory.enabled,
      aiMemory.learnedFacts,
      aiMemory.recentHistory,
      applyAiMemoryPatch,
      speakText,
      addPlan,
      updatePlan,
      deletePlan,
      addNote,
      updateNote,
      deleteNote,
      addLink,
      updateLink,
      deleteLink,
      updateSettings,
      setActiveView,
      setNotesDrawerOpen,
      recordAiInteraction,
      authUser,
      guestGeminiKey,
      t.byok.invalidKeyError,
      t.byok.overlayDesc,
      t.ai.networkError,
    ]
  );

  const startRecording = useCallback(
    async (keepQuestion = false, isAutoStart = false) => {
      clearAutoListenTimer();
      setErrorMsg(null);
      if (!keepQuestion) {
        setSummary(null);
        setActiveQuestion(null);
        setQuickReplies([]);
      }
      setRecordSeconds(0);
      cancelledRef.current = false;

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        setPhase("error");
        setErrorMsg(t.ai.micUnsupported);
        setShowTextFallback(true);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelledRef.current) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;

        // Connect live Web Audio analyser (safely wrapped so mobile devices still record even if AudioContext is restricted)
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          if (AudioCtx) {
            const audioCtx = new AudioCtx();
            if (audioCtx.state === "suspended") {
              await audioCtx.resume().catch(() => {});
            }
            audioCtxRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 128;
            analyser.smoothingTimeConstant = 0.78;
            source.connect(analyser);
            analyserRef.current = analyser;
          }
        } catch {
          analyserRef.current = null;
        }

        const preferredTypes = [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/mp4;codecs=mp4a.40.2",
          "audio/mp4",
          "audio/ogg;codecs=opus",
        ];
        const chosenType = preferredTypes.find(
          (mt) =>
            typeof MediaRecorder.isTypeSupported === "function" &&
            MediaRecorder.isTypeSupported(mt)
        );

        const recorder = chosenType
          ? new MediaRecorder(stream, { mimeType: chosenType })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };

        recorder.onstop = async () => {
          const wasCancelled = cancelledRef.current;
          const mimeType = recorder.mimeType || chosenType || "audio/mp4";
          const recordedBlob = new Blob(chunksRef.current, { type: mimeType });
          chunksRef.current = [];

          if (streamRef.current) {
            streamRef.current.getTracks().forEach((tr) => tr.stop());
            streamRef.current = null;
          }
          if (audioCtxRef.current) {
            audioCtxRef.current.close().catch(() => {});
            audioCtxRef.current = null;
          }
          analyserRef.current = null;

          if (wasCancelled) return;
          if (recordedBlob.size < 400) {
            setPhase("idle");
            return;
          }

          const audioBase64 = await blobToBase64(recordedBlob);
          await sendToAi({ audioBase64, audioMimeType: mimeType });
        };

        mediaRecorderRef.current = recorder;
        recorder.start(250);
        setPhase("listening");
      } catch {
        // On mobile Safari/Chrome, auto-starting mic outside a direct tap may be blocked — stay cleanly ready to tap!
        if (isAutoStart) {
          setPhase(keepQuestion ? "asking" : "idle");
        } else {
          setPhase("error");
          setErrorMsg(t.ai.micDenied);
        }
      }
    },
    [clearAutoListenTimer, sendToAi, t.ai.micDenied, t.ai.micUnsupported]
  );

  useEffect(() => {
    startRecordingRef.current = startRecording;
  }, [startRecording]);

  const stopRecordingAndSend = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const handleClose = useCallback(() => {
    cancelledRef.current = true;
    cleanupAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    sessionTurnsRef.current = [];
    setPhase("idle");
    setErrorMsg(null);
    setRecordSeconds(0);
    setSummary(null);
    setActiveQuestion(null);
    setQuickReplies([]);
    setLastTranscript(null);
    setShowTextFallback(false);
    setAiPanelOpen(false);
  }, [cleanupAudio, setAiPanelOpen]);

  // Auto-start listening only when the user has already connected their Gemini API key
  useEffect(() => {
    if (aiPanelOpen && hasGeminiKey) {
      sessionTurnsRef.current = [];
      const timer = setTimeout(() => {
        void startRecording(false, true);
      }, 60);
      return () => clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiPanelOpen, hasGeminiKey]);

  // Live recording timer
  useEffect(() => {
    if (phase !== "listening") return;
    const id = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Escape closes overlay cleanly; Space stops/sends or restarts recording
  useEffect(() => {
    if (!aiPanelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
        return;
      }
      if (e.code === "Space" && !showTextFallback) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
        e.preventDefault();
        if (phase === "listening") {
          stopRecordingAndSend();
        } else if (phase !== "processing") {
          void startRecording(phase === "asking");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    aiPanelOpen,
    handleClose,
    phase,
    showTextFallback,
    startRecording,
    stopRecordingAndSend,
  ]);

  if (!aiPanelOpen) return null;

  // BYOK Gate: Ask the user/guest to add their own free Google Gemini API key in Settings first!
  if (!hasGeminiKey) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
        onClick={handleClose}
      >
        <div
          className="w-full max-w-md vp-glass-strong rounded-3xl p-7 text-center space-y-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 mx-auto flex items-center justify-center">
            <KeyRound className="w-6 h-6 text-[var(--accent)]" />
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {t.byok.overlayTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {t.byok.overlayDesc}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                handleClose();
                setSettingsOpen(true);
              }}
              className="w-full h-11 rounded-full vp-btn-primary text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>{t.byok.openSettingsBtn}</span>
            </button>

            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>{t.byok.getFreeKey}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>

            <button
              type="button"
              onClick={handleClose}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] py-1 cursor-pointer"
            >
              {t.actions.close}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleOrbClick = () => {
    if (phase === "listening") {
      stopRecordingAndSend();
    } else if (phase !== "processing") {
      void startRecording(phase === "asking");
    }
  };

  const handleQuickReply = (answer: string) => {
    cancelledRef.current = true;
    cleanupAudio();
    cancelledRef.current = false;
    void sendToAi({ prompt: answer });
  };

  const handleUndo = async () => {
    if (!summary || summary.undone) return;
    for (const item of summary.createdPlans) {
      await deletePlan(item.plan.id);
    }
    for (const nid of summary.createdNoteIds) {
      await deleteNote(nid);
    }
    for (const lid of summary.createdLinkIds) {
      await deleteLink(lid);
    }
    setSummary({ ...summary, undone: true });
  };

  const handleTextFallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean || phase === "processing") return;
    setTextInput("");
    setShowTextFallback(false);
    void sendToAi({ prompt: clean });
  };

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(
      2,
      "0"
    )}`;

  const statusHeadline =
    phase === "listening"
      ? activeQuestion || t.ai.listening
      : phase === "processing"
      ? t.ai.thinking
      : phase === "asking"
      ? activeQuestion || t.ai.askingLabel
      : phase === "result"
      ? summary?.reply || t.ai.addedSummary
      : phase === "error"
      ? errorMsg || t.ai.micUnsupported
      : t.ai.micStart;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-6 bg-black/74 backdrop-blur-md"
      onClick={handleClose}
    >
      {/* Top Floating Quiet Bar */}
      <div
        className="fixed top-4 sm:top-5 inset-x-4 sm:inset-x-6 flex items-center justify-between max-w-4xl mx-auto vp-pt-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full vp-glass text-[11px] font-mono text-[var(--text-secondary)]">
            <span
              className={`w-2 h-2 rounded-full ${
                phase === "listening"
                  ? "bg-rose-500 animate-pulse"
                  : phase === "asking"
                  ? "bg-amber-400 animate-pulse"
                  : "bg-[var(--accent)]"
              }`}
            />
            <span>Gemini Voice</span>
            {phase === "listening" && (
              <span className="text-[var(--text-primary)] font-bold ms-1">
                {formatTimer(recordSeconds)}
              </span>
            )}
          </div>

          {aiMemory.enabled && aiMemory.learnedFacts.length > 0 && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full vp-glass text-[10.5px] font-mono text-[var(--text-muted)]">
              <Brain className="w-3 h-3 text-[var(--accent)]" />
              <span>{aiMemory.learnedFacts.length}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpeakReplies((v) => !v)}
            title={t.ai.toggleVoice}
            aria-label={t.ai.toggleVoice}
            className="w-9 h-9 rounded-full vp-glass flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {speakReplies ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 opacity-50" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (phase === "listening") {
                cancelledRef.current = true;
                cleanupAudio();
                setPhase("idle");
              }
              setShowTextFallback((v) => !v);
            }}
            title={t.ai.typeInstead}
            aria-label={t.ai.typeInstead}
            className={`w-9 h-9 rounded-full vp-glass flex items-center justify-center transition-colors cursor-pointer ${
              showTextFallback
                ? "text-[var(--accent)] border-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label={t.actions.close}
            className="w-9 h-9 rounded-full vp-glass flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Stage: Living Voice Vortex Orb + Interactive Q&A / Result Surface */}
      <div
        className="w-full max-w-xl flex flex-col items-center text-center gap-3 sm:gap-4 max-h-[84dvh] overflow-y-auto px-2 py-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Interactive Audio-Reactive Vortex Orb */}
        <button
          type="button"
          onClick={handleOrbClick}
          disabled={phase === "processing"}
          aria-label={phase === "listening" ? t.ai.micStop : t.ai.micStart}
          className="relative flex items-center justify-center group cursor-pointer disabled:cursor-wait focus:outline-none scale-90 sm:scale-100"
        >
          <VoiceVortexOrbCanvas
            phase={phase}
            analyserRef={analyserRef}
            accentHex={accentHex}
            secondaryHex={secondaryHex}
          />

          {/* Clean Center Icon Overlay */}
          <span className="absolute flex items-center justify-center w-14 h-14 rounded-full bg-black/25 backdrop-blur-sm border border-white/20 text-white group-hover:scale-105 transition-transform">
            {phase === "listening" ? (
              <Square className="w-5 h-5 fill-current" />
            ) : phase === "processing" ? (
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : phase === "asking" ? (
              <HelpCircle className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </span>
        </button>

        {/* Crisp Status / Follow-up Question / Spoken Confirmation */}
        <div className="space-y-1.5 max-w-md">
          {(phase === "asking" || (phase === "listening" && activeQuestion)) && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/35 text-[11px] font-mono text-amber-300">
              <HelpCircle className="w-3 h-3" />
              <span>{t.ai.askingLabel}</span>
            </span>
          )}

          <p className="text-base sm:text-lg font-medium text-white leading-snug">
            {statusHeadline}
          </p>

          {phase === "listening" && (
            <p className="text-xs font-mono text-white/55">
              {t.ai.tapWhenDone}
            </p>
          )}

          {phase === "asking" && lastTranscript && (
            <p className="text-xs italic text-white/50 line-clamp-2">
              “{lastTranscript}”
            </p>
          )}

          {phase === "result" && (
            <>
              {summary?.transcript && (
                <p className="text-xs italic text-white/55 line-clamp-2">
                  “{summary.transcript}”
                </p>
              )}
              <p className="text-[11px] font-mono text-white/45 pt-0.5">
                {t.ai.tapToSpeakAgain}
              </p>
            </>
          )}
        </div>

        {/* Smart Tappable Quick-Answer Pills during Interactive Clarification */}
        {(phase === "asking" || (phase === "listening" && activeQuestion)) &&
          quickReplies.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-md">
              {quickReplies.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleQuickReply(option)}
                  className="px-3.5 py-2 rounded-full vp-glass-strong border border-white/15 hover:border-[var(--accent)] text-xs font-medium text-white transition-all hover:scale-[1.03] cursor-pointer"
                >
                  {option}
                </button>
              ))}
            </div>
          )}

        {/* Non-plan mutation, settings & memory pills */}
        {phase === "result" &&
          summary &&
          (summary.updatedCount > 0 ||
            summary.deletedCount > 0 ||
            summary.createdNoteIds.length > 0 ||
            summary.updatedNotesCount > 0 ||
            summary.createdLinkIds.length > 0 ||
            summary.updatedLinksCount > 0 ||
            summary.settingsChanged ||
            summary.savedMemories.length > 0) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {summary.settingsChanged && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-emerald-300">
                  {t.ai.settingsUpdated}
                </span>
              )}
              {summary.updatedCount > 0 && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-emerald-300">
                  {t.ai.updatedSummary}: {summary.updatedCount}
                </span>
              )}
              {summary.deletedCount > 0 && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-rose-300">
                  {t.ai.deletedSummary}: {summary.deletedCount}
                </span>
              )}
              {summary.createdNoteIds.length > 0 && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-sky-300">
                  {t.ai.notesAdded}: {summary.createdNoteIds.length}
                </span>
              )}
              {summary.updatedNotesCount > 0 && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-sky-300">
                  {t.ai.notesUpdated}: {summary.updatedNotesCount}
                </span>
              )}
              {summary.createdLinkIds.length > 0 && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-amber-300">
                  {t.ai.linksAdded}: {summary.createdLinkIds.length}
                </span>
              )}
              {summary.updatedLinksCount > 0 && (
                <span className="px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-amber-300">
                  {t.ai.linksUpdated}: {summary.updatedLinksCount}
                </span>
              )}
              {summary.savedMemories.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full vp-glass text-[11px] font-mono text-violet-300">
                  <Brain className="w-3 h-3" />
                  <span>{t.ai.memorySaved}</span>
                </span>
              )}
            </div>
          )}

        {/* Scheduled Plan & Reminder Results */}
        {phase === "result" && summary && summary.createdPlans.length > 0 && (
          <div className="w-full max-w-md space-y-2 mt-1 text-start">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                {t.ai.addedSummary} ({summary.createdPlans.length})
              </span>

              {!summary.undone ? (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 text-xs font-medium text-white/60 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.ai.undoBatch}</span>
                </button>
              ) : (
                <span className="text-xs font-mono text-white/45">
                  {t.ai.undone}
                </span>
              )}
            </div>

            <div className="space-y-1.5 max-h-[240px] overflow-y-auto pe-1">
              {summary.createdPlans.map(({ plan, hasConflict }) => {
                const reminder = isPlanReminder(plan);
                return (
                  <button
                    key={plan.id}
                    type="button"
                    disabled={summary.undone}
                    onClick={() => {
                      handleClose();
                      openEditModal(plan);
                    }}
                    className={`w-full text-start p-3 rounded-2xl vp-glass-strong flex items-start gap-3 transition-all ${
                      summary.undone
                        ? "opacity-40 line-through"
                        : "hover:border-[var(--accent)] cursor-pointer"
                    }`}
                  >
                    {reminder ? (
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          backgroundColor: `${plan.color}28`,
                          color: plan.color,
                        }}
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span
                        className="w-2 h-8 rounded-full shrink-0 mt-0.5"
                        style={{ backgroundColor: plan.color }}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {plan.title}
                        </span>
                        {reminder ? (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold shrink-0"
                            style={{
                              backgroundColor: `${plan.color}24`,
                              color: plan.color,
                            }}
                          >
                            <Bell className="w-2.5 h-2.5" />
                            <span>{t.modal.reminderBadge}</span>
                          </span>
                        ) : (
                          hasConflict &&
                          !summary.undone && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[9.5px] font-semibold shrink-0">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>{t.vortex.multitaskBadge}</span>
                            </span>
                          )
                        )}
                      </div>

                      {plan.startTime && (
                        <div className="flex items-center gap-1 mt-0.5 text-[11px] font-mono text-[var(--text-muted)]">
                          {reminder ? (
                            <Bell className="w-3 h-3 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                          <span>
                            {new Date(plan.startTime).toLocaleDateString(locale, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                            })}
                            {" · "}
                            {new Date(plan.startTime).toLocaleTimeString(locale, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {!reminder && plan.endTime && (
                              <>
                                –
                                {new Date(plan.endTime).toLocaleTimeString(
                                  locale,
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </>
                            )}
                          </span>
                        </div>
                      )}

                      {plan.description && (
                        <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                          {plan.description}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quiet Optional Text Input (only shown if user clicks Keyboard icon or mic unavailable) */}
        {showTextFallback && (
          <form
            onSubmit={handleTextFallbackSubmit}
            className="w-full max-w-md vp-glass-strong rounded-2xl p-2 flex items-center gap-2 mt-2"
          >
            <input
              type="text"
              autoFocus
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t.ai.placeholder}
              className="flex-1 bg-transparent px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!textInput.trim()}
              className="w-9 h-9 rounded-xl vp-btn-primary flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
