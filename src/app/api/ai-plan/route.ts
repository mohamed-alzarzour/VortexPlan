import { connection } from "next/server";
import { getCurrentSession } from "@/lib/authSession";
import { decryptSecret } from "@/lib/cryptoAuth";
import {
  CATEGORY_PRESETS,
  isPlanReminder,
  type AiHistoryEntry,
  type BrandPalette,
  type Language,
  type MainView,
  type NoteItem,
  type Plan,
  type PlanCategory,
  type PlanPriority,
  type QuickLinkItem,
  type ThemeMode,
  type VortexMode,
} from "@/types/vortex";
import {
  parseNaturalLanguagePlan,
  type AiPlanResponse,
  type AiProposedPlan,
} from "@/lib/smartLocalParser";

export interface AiPlanUpdate {
  id: string;
  title?: string;
  description?: string;
  startTime?: string | null;
  endTime?: string | null;
  isReminder?: boolean;
}

export interface AiNoteUpdate {
  id: string;
  content: string;
}

export interface AiLinkUpdate {
  id: string;
  title?: string;
  url?: string;
}

export interface AiSettingsUpdate {
  language?: Language;
  theme?: ThemeMode;
  palette?: BrandPalette;
  vortexMode?: VortexMode;
  vortexDays?: number;
}

export interface AiUiActions {
  activeView?: MainView;
  notesDrawerOpen?: boolean;
}

export interface SessionTurn {
  role: "user" | "assistant";
  text: string;
}

export interface VoiceAiPlanResponse extends AiPlanResponse {
  transcript?: string;
  needsClarification?: boolean;
  quickReplies?: string[];
  plansToUpdate?: AiPlanUpdate[];
  planIdsToComplete?: string[];
  notesToUpdate?: AiNoteUpdate[];
  noteIdsToDelete?: string[];
  linksToUpdate?: AiLinkUpdate[];
  linkIdsToDelete?: string[];
  settingsUpdate?: AiSettingsUpdate;
  uiActions?: AiUiActions;
  memoriesToSave?: string[];
  memoriesToForget?: string[];
}

function getDefaultGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3-flash-preview";
}

export async function GET() {
  await connection();
  const session = await getCurrentSession();
  return Response.json({
    provider: "gemini",
    model: getDefaultGeminiModel(),
    configured: Boolean(session?.user.geminiApiKeyEnc),
    keyLast4: session?.user.geminiKeyLast4 ?? null,
  });
}

const VALID_CATEGORIES = new Set<PlanCategory>([
  "work",
  "study",
  "health",
  "personal",
  "meeting",
  "focus",
  "break",
]);
const VALID_PRIORITIES = new Set<PlanPriority>(["low", "medium", "high", "urgent"]);

function sanitizeProposedPlan(raw: Record<string, unknown>): AiProposedPlan | null {
  const title = String(raw.title || "").trim();
  if (!title) return null;

  const category: PlanCategory = VALID_CATEGORIES.has(raw.category as PlanCategory)
    ? (raw.category as PlanCategory)
    : "personal";
  const priority: PlanPriority = VALID_PRIORITIES.has(raw.priority as PlanPriority)
    ? (raw.priority as PlanPriority)
    : "medium";
  const color =
    typeof raw.color === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.color)
      ? raw.color
      : CATEGORY_PRESETS[category].color;

  const startTime =
    typeof raw.startTime === "string" && !Number.isNaN(new Date(raw.startTime).getTime())
      ? new Date(raw.startTime).toISOString()
      : null;

  const isReminder = Boolean(raw.isReminder) && Boolean(startTime);

  let endTime =
    typeof raw.endTime === "string" && !Number.isNaN(new Date(raw.endTime).getTime())
      ? new Date(raw.endTime).toISOString()
      : null;

  if (isReminder && startTime) {
    // Pure point marker on the timeline ("مقطع بالتايم لاين وبس")
    endTime = startTime;
  } else if (startTime && (!endTime || new Date(endTime) <= new Date(startTime))) {
    endTime = new Date(new Date(startTime).getTime() + 60 * 60_000).toISOString();
  }

  return {
    title,
    description: String(raw.description || "").trim(),
    startTime,
    endTime,
    isReminder,
    category,
    priority,
    color,
    allowOverlap: Boolean(raw.allowOverlap),
  };
}

function sanitizePlanUpdate(raw: Record<string, unknown>): AiPlanUpdate | null {
  const id = String(raw.id || "").trim();
  if (!id) return null;
  const out: AiPlanUpdate = { id };
  if (typeof raw.title === "string" && raw.title.trim()) out.title = raw.title.trim();
  if (typeof raw.description === "string") out.description = raw.description.trim();
  if (typeof raw.startTime === "string" && !Number.isNaN(new Date(raw.startTime).getTime())) {
    out.startTime = new Date(raw.startTime).toISOString();
  }
  if (typeof raw.endTime === "string" && !Number.isNaN(new Date(raw.endTime).getTime())) {
    out.endTime = new Date(raw.endTime).toISOString();
  }
  if (typeof raw.isReminder === "boolean") {
    out.isReminder = raw.isReminder;
    if (out.isReminder && out.startTime) {
      out.endTime = out.startTime;
    }
  }
  return out;
}

function sanitizeNoteUpdate(raw: Record<string, unknown>): AiNoteUpdate | null {
  const id = String(raw.id || "").trim();
  const content = String(raw.content || "").trim();
  if (!id || !content) return null;
  return { id, content };
}

function sanitizeLinkUpdate(raw: Record<string, unknown>): AiLinkUpdate | null {
  const id = String(raw.id || "").trim();
  if (!id) return null;
  const out: AiLinkUpdate = { id };
  if (typeof raw.title === "string" && raw.title.trim()) {
    out.title = raw.title.trim();
  }
  if (typeof raw.url === "string" && raw.url.trim()) {
    let cleanUrl = raw.url.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;
    out.url = cleanUrl;
  }
  if (!out.title && !out.url) return null;
  return out;
}

function sanitizeSettingsUpdate(raw: unknown): AiSettingsUpdate | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const out: AiSettingsUpdate = {};
  if (obj.language === "en" || obj.language === "ar" || obj.language === "tr") {
    out.language = obj.language;
  }
  if (obj.theme === "dark" || obj.theme === "light") {
    out.theme = obj.theme;
  }
  if (obj.palette === "noir" || obj.palette === "nordic" || obj.palette === "swiss") {
    out.palette = obj.palette;
  }
  if (obj.vortexMode === "2d" || obj.vortexMode === "3d" || obj.vortexMode === "blocks") {
    out.vortexMode = obj.vortexMode;
  }
  if (typeof obj.vortexDays === "number" && Number.isFinite(obj.vortexDays)) {
    out.vortexDays = Math.min(30, Math.max(1, Math.round(obj.vortexDays)));
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeUiActions(raw: unknown): AiUiActions | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const out: AiUiActions = {};
  if (
    obj.activeView === "vortex" ||
    obj.activeView === "todo" ||
    obj.activeView === "calendar" ||
    obj.activeView === "timeline"
  ) {
    out.activeView = obj.activeView;
  }
  if (typeof obj.notesDrawerOpen === "boolean") {
    out.notesDrawerOpen = obj.notesDrawerOpen;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function formatOffsetIso(offsetMinutes: number): string {
  const totalLocalAhead = -offsetMinutes;
  const sign = totalLocalAhead >= 0 ? "+" : "-";
  const abs = Math.abs(totalLocalAhead);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `${sign}${hh}:${mm}`;
}

function buildSystemPrompt(params: {
  localIsoWithOffset: string;
  offsetStr: string;
  language: Language;
  existingPlans: Plan[];
  existingNotes: NoteItem[];
  existingLinks: QuickLinkItem[];
  appContext: {
    vortexDays?: number;
    vortexMode?: string;
    theme?: string;
    palette?: string;
    activeView?: string;
    notesDrawerOpen?: boolean;
  };
  learnedFacts: string[];
  recentHistory: AiHistoryEntry[];
}): string {
  const {
    localIsoWithOffset,
    offsetStr,
    language,
    existingPlans,
    existingNotes,
    existingLinks,
    appContext,
    learnedFacts,
    recentHistory,
  } = params;

  const compactPlans = existingPlans.slice(0, 60).map((p) => ({
    id: p.id,
    title: p.title,
    startTime: p.startTime,
    endTime: p.endTime,
    isReminder: isPlanReminder(p),
    category: p.category,
    status: p.status,
  }));

  const compactNotes = existingNotes.slice(0, 20).map((n) => ({
    id: n.id,
    content: n.content.slice(0, 140),
  }));

  const compactLinks = existingLinks.slice(0, 20).map((l) => ({
    id: l.id,
    title: l.title,
    url: l.url,
  }));

  const compactHistory = recentHistory.slice(0, 10).map((h) => ({
    at: h.timestamp,
    user: h.transcript.slice(0, 180),
    ai: h.reply.slice(0, 160),
    actions: h.actionSummary,
  }));

  return `You are VortexPlan Voice AI — an intelligent, conversational, personal time-management voice assistant with FULL CONTROL over the VortexPlan app.
Current user local date & time: ${localIsoWithOffset} (timezone offset ${offsetStr}).
Current App State:
- language: "${language}" (supported: "en" English, "ar" Arabic, "tr" Turkish)
- theme: "${appContext.theme || "dark"}" (supported: "dark", "light")
- palette: "${appContext.palette || "swiss"}" (supported: "noir" Noir Horology, "nordic" Nordic Abyss, "swiss" Swiss Kinetic)
- vortexMode: "${appContext.vortexMode || "2d"}" (supported: "2d", "3d", "blocks")
- vortexDays: ${appContext.vortexDays || 5} (range 1..30)
- activeView: "${appContext.activeView || "vortex"}" (supported: "vortex", "todo", "calendar", "timeline")
- notesDrawerOpen: ${Boolean(appContext.notesDrawerOpen)}
LANGUAGE RULE: Always reply naturally, warmly, and concisely in the EXACT language the user just spoke (or in the newly requested language if they just asked to change the language!).

=== PERSISTENT USER MEMORY (Learned Habits & Preferences) ===
${learnedFacts.length > 0 ? JSON.stringify(learnedFacts) : "[]"}

=== RECENT PAST VOICE SESSIONS ===
${compactHistory.length > 0 ? JSON.stringify(compactHistory) : "[]"}

=== LIVE APP STATE ===
Existing plans & reminders (for conflict checks, rescheduling, pattern awareness, and schedule Q&A):
${JSON.stringify(compactPlans)}

Existing notes:
${JSON.stringify(compactNotes)}

Existing bookmark links:
${JSON.stringify(compactLinks)}

=== INTELLIGENT BEHAVIOR RULES ===
1. INTERACTIVE CLARIFICATION (ASK BEFORE GUESSING WHEN AMBIGUOUS!):
   - When the user mentions an event, lecture, meeting, study session, workout, or task WITH a start time (e.g., "عندي محاضرة الساعة 10", "I have a meeting at 3") BUT did NOT mention an end time or duration AND did NOT explicitly say "reminder / ذكرني / تذكير / hatırlat" (and no learned preference defines its exact duration):
     -> Set "needsClarification": true and leave "plansToCreate": [].
     -> Ask a brief, natural spoken question (1-2 short sentences max): ask whether they want it as a **Reminder point marker only** (تذكير فقط / مقطع بالتايم لاين) OR a **Time Block with a specific end time** (and when it ends).
     -> Provide 2-4 crisp tappable "quickReplies" in the user's spoken language (for example: ["تذكير فقط", "ساعة واحدة", "ساعتين"] or ["Reminder only", "1 hour", "2 hours"]).
   - When the user mentions a task/plan with NO time at all (e.g., "بدي أدرس رياضيات", "I need to finish the project") and hasn't said "add to to-do":
     -> Set "needsClarification": true and ask whether to put it in the unscheduled To-Do list or schedule it at a specific time (you can suggest an open slot based on existing plans!). Provide helpful "quickReplies".
   - When the user's requested time block directly overlaps an existing non-reminder plan in Existing plans (and they didn't already say "multitask / بالتوازي"):
     -> Set "needsClarification": true, name the conflicting plan + time, and ask whether to do both in parallel (multitask) or shift to the nearest free slot. Provide "quickReplies".
   - DO NOT BE ANNOYING / DO NOT OVER-ASK:
     * If the user explicitly said "remind me / reminder / ذكرني / تذكير / hatırlat" + time -> UNAMBIGUOUS! Set "isReminder": true, "needsClarification": false, and create immediately!
     * If the user ALREADY provided start time + duration/end time (e.g., "meeting at 7 for 2 hours", "من 10 لـ 12 محاضرة") -> UNAMBIGUOUS! Set "isReminder": false, "needsClarification": false, and create immediately!
     * If the user is answering your previous question in the conversation history (e.g., "خليها ريميندر بس", "تنتهي الساعة 12", "ساعتين", "بالتوازي") -> FINALIZE IMMEDIATELY with "needsClarification": false! Never ask a second redundant question unless truly impossible to schedule.
     * If the user asks an informational question about their schedule, free slots, notes, or bookmarks (e.g., "شو عندي بكرة؟", "what's on my schedule?") -> answer concisely from the live app state with "needsClarification": false and empty mutation arrays.

2. REMINDERS VS TIME BLOCKS:
   - "isReminder": true -> A crisp single-point marker cut on the timeline & Vortex ("مقطع بالتايم لاين وبس"). Set endTime equal to startTime! Use this for "remind me to...", gaming event alerts, check mail, take medicine, bedtime alert, or whenever the user chooses "reminder only".
   - "isReminder": false -> A full colored time block spanning from startTime to endTime. Chain sequential phrases ("after that", "then", "بعدها", "sonra") immediately after the previous plan's endTime.

3. CRITICAL TIMEZONE RULE:
   - ALWAYS format startTime and endTime using the user's exact local offset ${offsetStr} (for example, 10:00 AM on 2026-12-23 MUST be "2026-12-23T10:00:00${offsetStr}"). NEVER emit "Z" unless offset is +00:00!

4. FULL APP CONTROL — SETTINGS, APPEARANCE, NAVIGATION, LINKS & NOTES:
   - You CAN and MUST directly execute app settings & UI commands whenever the user asks! NEVER say you can't change language, theme, or links!
   - Changing language ("غير اللغة للعربي", "switch to English", "Türkçe yap"): set "settingsUpdate": { "language": "ar" | "en" | "tr" }.
   - Changing Dark / Light mode ("حول للوضع الفاتح", "شغل الدارك مود", "switch to light mode", "اعكس الوضع"): set "settingsUpdate": { "theme": "light" | "dark" } (if they say toggle/flip, pick the opposite of current theme "${appContext.theme || "dark"}").
   - Changing visual palette ("خلي الثيم نورديك", "noir theme", "swiss"): set "settingsUpdate": { "palette": "noir" | "nordic" | "swiss" }.
   - Changing Vortex mode or horizon days ("افتح الـ 3D", "حول للبلوكس", "خلي الدوامة 7 أيام"): set "settingsUpdate": { "vortexMode": "2d" | "3d" | "blocks", "vortexDays": 7 }.
   - Navigating views or opening/closing Notes & Links drawer ("افتح التقويم", "ورجيني المهام", "افتح الملاحظات والروابط", "سكر الملاحظات"): set "uiActions": { "activeView": "calendar", "notesDrawerOpen": true }.
   - Bookmark Links FULL CRUD:
     * Add new link -> "linksToCreate": [{ "title": "...", "url": "https://..." }].
     * Edit/rename/change URL of an existing link from Existing bookmark links -> "linksToUpdate": [{ "id": "exact-link-id", "title": "optional new title", "url": "optional new url" }].
     * Delete an existing link -> "linkIdsToDelete": ["exact-link-id"].
   - Notes FULL CRUD:
     * Add note -> "notesToCreate": [{ "content": "..." }].
     * Edit an existing note from Existing notes -> "notesToUpdate": [{ "id": "exact-note-id", "content": "updated note text" }].
     * Delete an existing note -> "noteIdsToDelete": ["exact-note-id"].
   - Plans Updates / Completion / Deletion:
     * Put shopping lists (e.g., "Buy: chicken, vegetables, rice") or extra context cleanly inside "description".
     * Use "plansToUpdate" or "planIdsToDelete" with exact existing plan "id" to move, rename, convert reminder/block, or cancel.
     * Use "planIdsToComplete" with exact existing plan "id" when the user says they finished/completed a task.

5. LONG-TERM HABIT LEARNING ("memoriesToSave" / "memoriesToForget"):
   - Only when the user reveals a reusable personal routine, preference, or standing rule (e.g., "محاضراتي عادة ساعتين", "أنام الساعة 10 بالليل", "أفضل تذكيرات الألعاب تكون ريميندر فقط", "Prefer 90-min gym sessions"), output 1-2 short concise facts in "memoriesToSave".
   - Do NOT save temporary one-off tasks as long-term memory. If a new preference contradicts an old fact in PERSISTENT USER MEMORY, list the exact old fact string in "memoriesToForget".

6. SILENT / UNCLEAR AUDIO:
   - If the audio is silent or unintelligible, return empty arrays, "needsClarification": false, and a gentle 1-sentence reply asking them to speak again.

7. OUTPUT FORMAT — Return ONLY valid JSON matching this exact schema:
{
  "transcript": "Faithful transcript of what the user just said in the audio (or their text input)",
  "reply": "Short, natural spoken-style confirmation, answer, or clarification question",
  "needsClarification": false,
  "quickReplies": [],
  "plansToCreate": [
    {
      "title": "Concise plan or reminder title",
      "description": "Optional details or shopping list",
      "startTime": "YYYY-MM-DDTHH:mm:ss${offsetStr} or null",
      "endTime": "YYYY-MM-DDTHH:mm:ss${offsetStr} or null",
      "isReminder": false,
      "category": "work | study | health | personal | meeting | focus | break",
      "priority": "low | medium | high | urgent",
      "allowOverlap": false
    }
  ],
  "plansToUpdate": [
    { "id": "existing-plan-id", "title": "optional", "startTime": "optional", "endTime": "optional", "isReminder": false, "description": "optional" }
  ],
  "planIdsToComplete": [],
  "planIdsToDelete": [],
  "notesToCreate": [{ "content": "..." }],
  "notesToUpdate": [{ "id": "existing-note-id", "content": "new content" }],
  "noteIdsToDelete": [],
  "linksToCreate": [{ "title": "...", "url": "https://..." }],
  "linksToUpdate": [{ "id": "existing-link-id", "title": "optional", "url": "optional" }],
  "linkIdsToDelete": [],
  "settingsUpdate": {
    "language": "optional: en | ar | tr",
    "theme": "optional: dark | light",
    "palette": "optional: noir | nordic | swiss",
    "vortexMode": "optional: 2d | 3d | blocks",
    "vortexDays": 5
  },
  "uiActions": {
    "activeView": "optional: vortex | todo | calendar | timeline",
    "notesDrawerOpen": true
  },
  "memoriesToSave": [],
  "memoriesToForget": []
}
IMPORTANT: Omit "settingsUpdate" and "uiActions" (or leave them as {}) unless the user actually requested changing a setting or switching view/drawer!`;
}

function normalizeAudioMimeType(raw?: string): string {
  if (!raw) return "audio/webm";
  const base = raw.split(";")[0].trim().toLowerCase();
  if (base === "audio/x-m4a" || base === "audio/m4a") {
    return "audio/mp4";
  }
  if (
    base === "audio/webm" ||
    base === "audio/mp4" ||
    base === "audio/ogg" ||
    base === "audio/wav" ||
    base === "audio/mpeg" ||
    base === "audio/aac"
  ) {
    return base;
  }
  return "audio/webm";
}

function parseAiJsonResponse(
  parsed: Record<string, unknown>,
  provider: "gemini" | "openai",
  model: string,
  fallbackTranscript?: string
): VoiceAiPlanResponse {
  return {
    provider,
    model,
    transcript:
      typeof parsed.transcript === "string" && parsed.transcript.trim()
        ? parsed.transcript.trim()
        : fallbackTranscript || undefined,
    reply: String(parsed.reply || "Done!"),
    needsClarification: Boolean(parsed.needsClarification),
    quickReplies: Array.isArray(parsed.quickReplies)
      ? parsed.quickReplies
          .map((q) => String(q || "").trim())
          .filter(Boolean)
          .slice(0, 4)
      : [],
    plansToCreate: Array.isArray(parsed.plansToCreate)
      ? parsed.plansToCreate
          .map((p: Record<string, unknown>) => sanitizeProposedPlan(p))
          .filter((x: AiProposedPlan | null): x is AiProposedPlan => x !== null)
      : [],
    plansToUpdate: Array.isArray(parsed.plansToUpdate)
      ? parsed.plansToUpdate
          .map((u: Record<string, unknown>) => sanitizePlanUpdate(u))
          .filter((x: AiPlanUpdate | null): x is AiPlanUpdate => x !== null)
      : [],
    planIdsToComplete: Array.isArray(parsed.planIdsToComplete)
      ? parsed.planIdsToComplete.map(String)
      : [],
    planIdsToDelete: Array.isArray(parsed.planIdsToDelete)
      ? parsed.planIdsToDelete.map(String)
      : [],
    notesToCreate: Array.isArray(parsed.notesToCreate)
      ? parsed.notesToCreate
          .filter((n: Record<string, unknown>) => n?.content)
          .map((n: Record<string, unknown>) => ({
            content: String(n.content),
          }))
      : [],
    notesToUpdate: Array.isArray(parsed.notesToUpdate)
      ? parsed.notesToUpdate
          .map((n: Record<string, unknown>) => sanitizeNoteUpdate(n))
          .filter((x: AiNoteUpdate | null): x is AiNoteUpdate => x !== null)
      : [],
    noteIdsToDelete: Array.isArray(parsed.noteIdsToDelete)
      ? parsed.noteIdsToDelete.map(String)
      : [],
    linksToCreate: Array.isArray(parsed.linksToCreate)
      ? parsed.linksToCreate
          .filter((l: Record<string, unknown>) => l?.title && l?.url)
          .map((l: Record<string, unknown>) => ({
            title: String(l.title),
            url: String(l.url),
          }))
      : [],
    linksToUpdate: Array.isArray(parsed.linksToUpdate)
      ? parsed.linksToUpdate
          .map((l: Record<string, unknown>) => sanitizeLinkUpdate(l))
          .filter((x: AiLinkUpdate | null): x is AiLinkUpdate => x !== null)
      : [],
    linkIdsToDelete: Array.isArray(parsed.linkIdsToDelete)
      ? parsed.linkIdsToDelete.map(String)
      : [],
    settingsUpdate: sanitizeSettingsUpdate(parsed.settingsUpdate),
    uiActions: sanitizeUiActions(parsed.uiActions),
    memoriesToSave: Array.isArray(parsed.memoriesToSave)
      ? parsed.memoriesToSave
          .map((m) => String(m || "").trim())
          .filter(Boolean)
          .slice(0, 4)
      : [],
    memoriesToForget: Array.isArray(parsed.memoriesToForget)
      ? parsed.memoriesToForget
          .map((m) => String(m || "").trim())
          .filter(Boolean)
          .slice(0, 4)
      : [],
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt = String(body.prompt || "").trim();
    const audioBase64 =
      typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
    const audioMimeType = normalizeAudioMimeType(body.audioMimeType);

    const language: Language =
      body.language === "ar" || body.language === "tr" ? body.language : "en";
    const clientNow = body.nowIso ? new Date(body.nowIso) : new Date();
    const timezoneOffsetMin = Number(body.timezoneOffsetMin ?? 0);
    const offsetStr = formatOffsetIso(timezoneOffsetMin);
    const localIsoWithOffset =
      typeof body.localIsoWithOffset === "string" && body.localIsoWithOffset
        ? body.localIsoWithOffset
        : clientNow.toISOString();

    const existingPlans: Plan[] = Array.isArray(body.existingPlans)
      ? body.existingPlans
      : [];
    const existingNotes: NoteItem[] = Array.isArray(body.existingNotes)
      ? body.existingNotes
      : [];
    const existingLinks: QuickLinkItem[] = Array.isArray(body.existingLinks)
      ? body.existingLinks
      : [];
    const appContext =
      body.appContext && typeof body.appContext === "object"
        ? body.appContext
        : {};
    const learnedFacts: string[] = Array.isArray(body.learnedFacts)
      ? body.learnedFacts.map(String).slice(0, 25)
      : [];
    const recentHistory: AiHistoryEntry[] = Array.isArray(body.recentHistory)
      ? body.recentHistory.slice(0, 12)
      : [];
    const sessionTurns: SessionTurn[] = Array.isArray(body.sessionTurns)
      ? body.sessionTurns
          .filter(
            (t: unknown): t is SessionTurn =>
              Boolean(t) &&
              typeof t === "object" &&
              ((t as SessionTurn).role === "user" ||
                (t as SessionTurn).role === "assistant") &&
              typeof (t as SessionTurn).text === "string" &&
              (t as SessionTurn).text.trim().length > 0
          )
          .slice(-10)
      : [];

    if (!prompt && !audioBase64) {
      return Response.json(
        { error: "Provide either voice audio or a text prompt." },
        { status: 400 }
      );
    }

    // STRICT BYOK (Bring Your Own Key):
    // Authenticated users use their own AES-256-GCM encrypted Gemini key from Settings;
    // Guests pass their own browser-saved key via `x-gemini-api-key` header.
    const session = await getCurrentSession();
    const headerGuestKey = request.headers.get("x-gemini-api-key")?.trim() || "";
    const userGeminiKey = session
      ? decryptSecret(session.user.geminiApiKeyEnc) || headerGuestKey
      : headerGuestKey;

    if (!userGeminiKey) {
      return Response.json(
        {
          error: "API_KEY_REQUIRED",
          message:
            "Please add your own free Google Gemini API key in Settings to activate Voice AI.",
        },
        { status: 402 }
      );
    }

    const defaultModel = getDefaultGeminiModel();
    const systemPrompt = buildSystemPrompt({
      localIsoWithOffset,
      offsetStr,
      language,
      existingPlans,
      existingNotes,
      existingLinks,
      appContext,
      learnedFacts,
      recentHistory,
    });

    // TIER 1: Google Gemini Native Audio + Multi-Turn Reasoning with Automatic Failover
    {
      const contents: { role: "user" | "model"; parts: Record<string, unknown>[] }[] =
        sessionTurns.map((turn) => ({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: turn.text }],
        }));

      const latestUserParts: Record<string, unknown>[] = [];
      if (audioBase64) {
        latestUserParts.push({
          inlineData: {
            mimeType: audioMimeType,
            data: audioBase64,
          },
        });
        latestUserParts.push({
          text:
            prompt ||
            "Listen to my latest voice message, transcribe it faithfully into `transcript`, continue the conversation if I'm answering your question, ask a brief clarification if key time/reminder details are ambiguous, or execute my request immediately when clear.",
        });
      } else {
        latestUserParts.push({ text: prompt });
      }

      contents.push({ role: "user", parts: latestUserParts });

      const modelChain = Array.from(
        new Set([
          defaultModel,
          "gemini-3-flash-preview",
          "gemini-3.1-flash-lite",
          "gemini-3.5-flash",
          "gemini-3.5-flash-lite",
        ])
      );

      let lastStatus = 0;
      for (const candidateModel of modelChain) {
        try {
          const generationConfig: Record<string, unknown> = {
            temperature: 0.25,
            responseMimeType: "application/json",
          };
          // Keep full Flash models super snappy (<2s) for live voice conversation
          if (
            (candidateModel.includes("gemini-3-flash") ||
              candidateModel.includes("gemini-3.5-flash")) &&
            !candidateModel.includes("lite")
          ) {
            generationConfig.thinkingConfig = { thinkingLevel: "minimal" };
          }

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
              candidateModel
            )}:generateContent?key=${encodeURIComponent(userGeminiKey)}`,
            {
              method: "POST",
              signal: AbortSignal.timeout(12_000),
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents,
                generationConfig,
              }),
            }
          );

          lastStatus = res.status;
          if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (typeof text === "string") {
              const parsed = JSON.parse(text) as Record<string, unknown>;
              return Response.json(
                parseAiJsonResponse(parsed, "gemini", candidateModel, prompt)
              );
            }
          } else {
            const errText = await res.text();
            console.error(
              `Gemini API error (${candidateModel}):`,
              res.status,
              errText.slice(0, 200)
            );
            // If the user's API key itself is invalid/unauthorized, stop trying fallbacks immediately
            if (res.status === 400 && /API_KEY_INVALID|API key not valid/i.test(errText)) {
              return Response.json(
                { error: "INVALID_API_KEY", message: "Your Gemini API key appears invalid." },
                { status: 401 }
              );
            }
            if (res.status === 401 || res.status === 403) {
              return Response.json(
                { error: "INVALID_API_KEY", message: "Your Gemini API key was rejected by Google." },
                { status: 401 }
              );
            }
          }
        } catch (err) {
          console.error(`Gemini AI call failed (${candidateModel}):`, err);
        }
      }

      if (audioBase64 && !prompt) {
        return Response.json(
          {
            provider: "local",
            model: "vortex-smart-nlp",
            reply:
              language === "ar"
                ? "تعذر معالجة التسجيل الصوتي حالياً. تأكد من مفتاح Gemini API أو حاول مجدداً."
                : language === "tr"
                ? "Ses kaydı işlenemedi. Gemini API anahtarını kontrol edip tekrar dene."
                : "Could not process the audio recording right now. Please try again.",
            needsClarification: false,
            quickReplies: [],
            plansToCreate: [],
            plansToUpdate: [],
            planIdsToDelete: [],
            notesToCreate: [],
            linksToCreate: [],
            memoriesToSave: [],
            memoriesToForget: [],
          } satisfies VoiceAiPlanResponse,
          { status: lastStatus === 429 ? 429 : 200 }
        );
      }
    }

    // Built-in text fallback if all Gemini calls temporarily fail on text
    const localResult = parseNaturalLanguagePlan(prompt, language, clientNow);
    return Response.json({
      ...localResult,
      transcript: prompt,
      needsClarification: false,
      quickReplies: [],
      plansToUpdate: [],
      memoriesToSave: [],
      memoriesToForget: [],
    } satisfies VoiceAiPlanResponse);
  } catch (error) {
    console.error("POST /api/ai-plan error:", error);
    return Response.json({ error: "AI planner error" }, { status: 500 });
  }
}
