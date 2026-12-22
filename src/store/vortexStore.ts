"use client";

import { create } from "zustand";
import {
  DEFAULT_AI_MEMORY,
  DEFAULT_SETTINGS,
  type AiHistoryEntry,
  type AiMemoryState,
  type AuthUser,
  type MainView,
  type NoteItem,
  type Plan,
  type QuickLinkItem,
  type StorageMode,
  type VortexSettings,
} from "@/types/vortex";
import { createSampleData } from "@/lib/seedData";

const LOCAL_STORAGE_KEY = "vortexplan_state_v1";
const GUEST_GEMINI_KEY_STORAGE = "vortexplan_guest_gemini_key_v1";
const UI_PREFS_STORAGE_KEY = "vortexplan_ui_prefs_v1";

type CachedUiPrefs = Pick<
  VortexSettings,
  "language" | "theme" | "palette" | "vortexMode" | "vortexDays"
>;

function readCachedUiPrefs(): Partial<CachedUiPrefs> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<CachedUiPrefs>;
  } catch {
    return null;
  }
}

function writeCachedUiPrefs(settings: VortexSettings) {
  if (typeof window === "undefined") return;
  try {
    const prefs: CachedUiPrefs = {
      language: settings.language,
      theme: settings.theme,
      palette: settings.palette,
      vortexMode: settings.vortexMode,
      vortexDays: settings.vortexDays,
    };
    window.localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

interface PersistedLocalPayload {
  plans: Plan[];
  notes: NoteItem[];
  links: QuickLinkItem[];
  settings: VortexSettings;
  aiMemory?: AiMemoryState;
  seeded?: boolean;
}

function readLocalPayload(): PersistedLocalPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedLocalPayload;
  } catch {
    return null;
  }
}

function writeLocalPayload(payload: PersistedLocalPayload) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function readGuestGeminiKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(GUEST_GEMINI_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function writeGuestGeminiKey(key: string) {
  if (typeof window === "undefined") return;
  try {
    if (key) {
      window.localStorage.setItem(GUEST_GEMINI_KEY_STORAGE, key);
    } else {
      window.localStorage.removeItem(GUEST_GEMINI_KEY_STORAGE);
    }
  } catch {
    // ignore
  }
}

interface VortexStoreState {
  hydrated: boolean;
  storageMode: StorageMode;
  authUser: AuthUser | null;
  guestGeminiKey: string;

  activeView: MainView;
  settingsOpen: boolean;
  notesDrawerOpen: boolean;
  aiPanelOpen: boolean;

  plans: Plan[];
  notes: NoteItem[];
  links: QuickLinkItem[];
  settings: VortexSettings;
  aiMemory: AiMemoryState;

  modalOpen: boolean;
  editingPlan: Plan | null;
  prefillStart: Date | null;
  prefillEnd: Date | null;
  prefillUnscheduled: boolean;

  bootstrap: () => Promise<void>;
  logout: () => Promise<void>;
  saveGeminiApiKey: (apiKey: string) => Promise<{ ok: boolean; error?: string }>;
  removeGeminiApiKey: () => Promise<void>;

  setActiveView: (view: MainView) => void;
  setSettingsOpen: (open: boolean) => void;
  setNotesDrawerOpen: (open: boolean) => void;
  toggleNotesDrawer: () => void;
  setAiPanelOpen: (open: boolean) => void;
  toggleAiPanel: () => void;

  openCreateModal: (opts?: {
    start?: Date;
    end?: Date;
    unscheduled?: boolean;
  }) => void;
  openEditModal: (plan: Plan) => void;
  closeModal: () => void;

  addPlan: (
    planInput: Omit<Plan, "id" | "createdAt" | "updatedAt" | "completedAt">
  ) => Promise<Plan>;
  updatePlan: (id: string, patch: Partial<Plan>) => Promise<void>;
  togglePlanComplete: (id: string) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;

  addNote: (content: string, color?: string) => Promise<NoteItem | null>;
  updateNote: (
    id: string,
    patch: Partial<Pick<NoteItem, "content" | "color" | "pinned">>
  ) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  addLink: (title: string, url: string) => Promise<QuickLinkItem | null>;
  updateLink: (
    id: string,
    patch: Partial<Pick<QuickLinkItem, "title" | "url">>
  ) => Promise<void>;
  deleteLink: (id: string) => Promise<void>;

  updateSettings: (patch: Partial<VortexSettings>) => Promise<void>;
  recordAiInteraction: (entry: Omit<AiHistoryEntry, "id" | "timestamp">) => void;
  applyAiMemoryPatch: (factsToSave: string[], factsToForget?: string[]) => void;
  removeAiMemoryFact: (fact: string) => void;
  setAiMemoryEnabled: (enabled: boolean) => void;
  clearAiMemory: () => void;
  loadSampleData: () => Promise<void>;
  clearAllData: () => Promise<void>;
  importJsonData: (raw: string) => boolean;
}

export const useVortexStore = create<VortexStoreState>((set, get) => {
  // Only persist Guest data into shared browser localStorage so signed-in accounts never leak into Guest storage
  const persistIfGuest = () => {
    if (get().authUser) return;
    const { plans, notes, links, settings, aiMemory } = get();
    writeLocalPayload({ plans, notes, links, settings, aiMemory, seeded: true });
  };

  const syncAiMemoryToServer = () => {
    if (!get().authUser) return;
    fetch("/api/ai-memory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(get().aiMemory),
    }).catch(console.error);
  };

  return {
    hydrated: false,
    storageMode: "local",
    authUser: null,
    guestGeminiKey: "",

    activeView: "vortex",
    settingsOpen: false,
    notesDrawerOpen: false,
    aiPanelOpen: false,

    plans: [],
    notes: [],
    links: [],
    settings: DEFAULT_SETTINGS,
    aiMemory: DEFAULT_AI_MEMORY,

    modalOpen: false,
    editingPlan: null,
    prefillStart: null,
    prefillEnd: null,
    prefillUnscheduled: false,

    bootstrap: async () => {
      if (get().hydrated) return;

      const guestKey = readGuestGeminiKey();
      const cachedPrefs = readCachedUiPrefs();
      if (cachedPrefs) {
        set((state) => ({
          settings: {
            ...state.settings,
            language: cachedPrefs.language ?? state.settings.language,
            theme: cachedPrefs.theme ?? state.settings.theme,
            palette: cachedPrefs.palette ?? state.settings.palette,
            vortexMode: cachedPrefs.vortexMode ?? state.settings.vortexMode,
            vortexDays: cachedPrefs.vortexDays ?? state.settings.vortexDays,
          },
        }));
      }

      try {
        const res = await fetch("/api/bootstrap", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.user) {
            const mergedSettings: VortexSettings = {
              language: data.settings?.language ?? DEFAULT_SETTINGS.language,
              theme: data.settings?.theme ?? DEFAULT_SETTINGS.theme,
              palette: data.settings?.palette ?? DEFAULT_SETTINGS.palette,
              vortexMode: data.settings?.vortexMode ?? DEFAULT_SETTINGS.vortexMode,
              vortexDays: data.settings?.vortexDays ?? DEFAULT_SETTINGS.vortexDays,
              birthdate: data.settings?.birthdate ?? DEFAULT_SETTINGS.birthdate,
            };
            const mergedMemory: AiMemoryState = {
              enabled: data.aiMemory?.enabled ?? DEFAULT_AI_MEMORY.enabled,
              learnedFacts: Array.isArray(data.aiMemory?.learnedFacts)
                ? data.aiMemory.learnedFacts
                : [],
              recentHistory: Array.isArray(data.aiMemory?.recentHistory)
                ? data.aiMemory.recentHistory
                : [],
            };
            writeCachedUiPrefs(mergedSettings);
            set({
              authUser: data.user as AuthUser,
              guestGeminiKey: guestKey,
              storageMode: data.storage === "neon" ? "neon" : "local",
              plans: Array.isArray(data.plans) ? data.plans : [],
              notes: Array.isArray(data.notes) ? data.notes : [],
              links: Array.isArray(data.links) ? data.links : [],
              settings: mergedSettings,
              aiMemory: mergedMemory,
              hydrated: true,
            });
            return;
          }
        }
      } catch {
        // Fall back to Guest browser mode
      }

      // Guest Mode: load or seed local browser workspace
      const local = readLocalPayload();
      if (local) {
        const mergedSettings: VortexSettings = {
          language: local.settings?.language ?? DEFAULT_SETTINGS.language,
          theme: local.settings?.theme ?? DEFAULT_SETTINGS.theme,
          palette: local.settings?.palette ?? DEFAULT_SETTINGS.palette,
          vortexMode: local.settings?.vortexMode ?? DEFAULT_SETTINGS.vortexMode,
          vortexDays: local.settings?.vortexDays ?? DEFAULT_SETTINGS.vortexDays,
          birthdate: local.settings?.birthdate ?? DEFAULT_SETTINGS.birthdate,
        };
        const mergedAiMemory: AiMemoryState = {
          enabled: local.aiMemory?.enabled ?? DEFAULT_AI_MEMORY.enabled,
          learnedFacts: Array.isArray(local.aiMemory?.learnedFacts)
            ? local.aiMemory.learnedFacts
            : [],
          recentHistory: Array.isArray(local.aiMemory?.recentHistory)
            ? local.aiMemory.recentHistory
            : [],
        };
        writeCachedUiPrefs(mergedSettings);
        set({
          authUser: null,
          guestGeminiKey: guestKey,
          storageMode: "local",
          plans: local.plans ?? [],
          notes: local.notes ?? [],
          links: local.links ?? [],
          settings: mergedSettings,
          aiMemory: mergedAiMemory,
          hydrated: true,
        });
      } else {
        const sample = createSampleData();
        writeCachedUiPrefs(DEFAULT_SETTINGS);
        set({
          authUser: null,
          guestGeminiKey: guestKey,
          storageMode: "local",
          plans: sample.plans,
          notes: sample.notes,
          links: sample.links,
          settings: DEFAULT_SETTINGS,
          aiMemory: DEFAULT_AI_MEMORY,
          hydrated: true,
        });
        writeLocalPayload({
          plans: sample.plans,
          notes: sample.notes,
          links: sample.links,
          settings: DEFAULT_SETTINGS,
          aiMemory: DEFAULT_AI_MEMORY,
          seeded: true,
        });
      }
    },

    logout: async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // ignore network errors
      }
      set({
        authUser: null,
        hydrated: false,
        plans: [],
        notes: [],
        links: [],
        aiMemory: DEFAULT_AI_MEMORY,
        settingsOpen: false,
        aiPanelOpen: false,
      });
    },

    saveGeminiApiKey: async (rawKey) => {
      const clean = rawKey.trim();
      if (clean.length < 15) {
        return { ok: false, error: "INVALID_KEY" };
      }

      const user = get().authUser;
      if (user) {
        try {
          const res = await fetch("/api/settings/api-key", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ apiKey: clean }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data.error || "SERVER_ERROR" };
          }
          set({
            authUser: {
              ...user,
              hasGeminiKey: true,
              geminiKeyLast4: data.geminiKeyLast4 ?? clean.slice(-4),
            },
          });
          return { ok: true };
        } catch {
          return { ok: false, error: "SERVER_ERROR" };
        }
      }

      writeGuestGeminiKey(clean);
      set({ guestGeminiKey: clean });
      return { ok: true };
    },

    removeGeminiApiKey: async () => {
      const user = get().authUser;
      if (user) {
        await fetch("/api/settings/api-key", { method: "DELETE" }).catch(
          console.error
        );
        set({
          authUser: {
            ...user,
            hasGeminiKey: false,
            geminiKeyLast4: null,
          },
        });
        return;
      }

      writeGuestGeminiKey("");
      set({ guestGeminiKey: "" });
    },

    setActiveView: (view) => set({ activeView: view }),
    setSettingsOpen: (open) => set({ settingsOpen: open }),
    setNotesDrawerOpen: (open) => set({ notesDrawerOpen: open }),
    toggleNotesDrawer: () =>
      set((state) => ({ notesDrawerOpen: !state.notesDrawerOpen })),
    setAiPanelOpen: (open) => set({ aiPanelOpen: open }),
    toggleAiPanel: () =>
      set((state) => ({ aiPanelOpen: !state.aiPanelOpen })),

    openCreateModal: (opts) =>
      set({
        modalOpen: true,
        editingPlan: null,
        prefillStart: opts?.start ?? null,
        prefillEnd: opts?.end ?? null,
        prefillUnscheduled: Boolean(opts?.unscheduled),
      }),

    openEditModal: (plan) =>
      set({
        modalOpen: true,
        editingPlan: plan,
        prefillStart: null,
        prefillEnd: null,
        prefillUnscheduled: false,
      }),

    closeModal: () =>
      set({
        modalOpen: false,
        editingPlan: null,
        prefillStart: null,
        prefillEnd: null,
        prefillUnscheduled: false,
      }),

    addPlan: async (planInput) => {
      const nowIso = new Date().toISOString();
      const newPlan: Plan = {
        ...planInput,
        id: crypto.randomUUID(),
        completedAt: planInput.status === "completed" ? nowIso : null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      set((state) => ({ plans: [...state.plans, newPlan] }));
      persistIfGuest();

      if (get().authUser) {
        fetch("/api/plans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newPlan),
        }).catch(console.error);
      }

      return newPlan;
    },

    updatePlan: async (id, patch) => {
      const nowIso = new Date().toISOString();
      set((state) => ({
        plans: state.plans.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: nowIso } : p
        ),
      }));
      persistIfGuest();

      if (get().authUser) {
        fetch(`/api/plans/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }).catch(console.error);
      }
    },

    togglePlanComplete: async (id) => {
      const existing = get().plans.find((p) => p.id === id);
      if (!existing) return;
      const isCompleting = existing.status !== "completed";
      await get().updatePlan(id, {
        status: isCompleting ? "completed" : "pending",
        completedAt: isCompleting ? new Date().toISOString() : null,
      });
    },

    deletePlan: async (id) => {
      set((state) => ({
        plans: state.plans.filter((p) => p.id !== id),
      }));
      persistIfGuest();

      if (get().authUser) {
        fetch(`/api/plans/${id}`, { method: "DELETE" }).catch(console.error);
      }
    },

    addNote: async (content, color = "#38bdf8") => {
      const trimmed = content.trim();
      if (!trimmed) return null;
      const note: NoteItem = {
        id: crypto.randomUUID(),
        content: trimmed,
        color,
        pinned: false,
        createdAt: new Date().toISOString(),
      };
      set((state) => ({ notes: [note, ...state.notes] }));
      persistIfGuest();

      if (get().authUser) {
        fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(note),
        }).catch(console.error);
      }
      return note;
    },

    updateNote: async (id, patch) => {
      const cleanPatch: Partial<Pick<NoteItem, "content" | "color" | "pinned">> = {};
      if (typeof patch.content === "string" && patch.content.trim()) {
        cleanPatch.content = patch.content.trim();
      }
      if (typeof patch.color === "string" && patch.color.trim()) {
        cleanPatch.color = patch.color.trim();
      }
      if (typeof patch.pinned === "boolean") {
        cleanPatch.pinned = patch.pinned;
      }
      if (Object.keys(cleanPatch).length === 0) return;

      set((state) => ({
        notes: state.notes.map((n) =>
          n.id === id ? { ...n, ...cleanPatch } : n
        ),
      }));
      persistIfGuest();

      if (get().authUser) {
        fetch(`/api/notes/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanPatch),
        }).catch(console.error);
      }
    },

    deleteNote: async (id) => {
      set((state) => ({ notes: state.notes.filter((n) => n.id !== id) }));
      persistIfGuest();
      if (get().authUser) {
        fetch(`/api/notes/${id}`, { method: "DELETE" }).catch(console.error);
      }
    },

    addLink: async (title, url) => {
      const cleanTitle = title.trim();
      let cleanUrl = url.trim();
      if (!cleanTitle || !cleanUrl) return null;
      if (!/^https?:\/\//i.test(cleanUrl)) {
        cleanUrl = `https://${cleanUrl}`;
      }
      const link: QuickLinkItem = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        url: cleanUrl,
        createdAt: new Date().toISOString(),
      };
      set((state) => ({ links: [link, ...state.links] }));
      persistIfGuest();

      if (get().authUser) {
        fetch("/api/links", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(link),
        }).catch(console.error);
      }
      return link;
    },

    updateLink: async (id, patch) => {
      const cleanPatch: Partial<Pick<QuickLinkItem, "title" | "url">> = {};
      if (typeof patch.title === "string" && patch.title.trim()) {
        cleanPatch.title = patch.title.trim();
      }
      if (typeof patch.url === "string" && patch.url.trim()) {
        let cleanUrl = patch.url.trim();
        if (!/^https?:\/\//i.test(cleanUrl)) {
          cleanUrl = `https://${cleanUrl}`;
        }
        cleanPatch.url = cleanUrl;
      }
      if (Object.keys(cleanPatch).length === 0) return;

      set((state) => ({
        links: state.links.map((l) =>
          l.id === id ? { ...l, ...cleanPatch } : l
        ),
      }));
      persistIfGuest();

      if (get().authUser) {
        fetch(`/api/links/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanPatch),
        }).catch(console.error);
      }
    },

    deleteLink: async (id) => {
      set((state) => ({ links: state.links.filter((l) => l.id !== id) }));
      persistIfGuest();
      if (get().authUser) {
        fetch(`/api/links/${id}`, { method: "DELETE" }).catch(console.error);
      }
    },

    updateSettings: async (patch) => {
      set((state) => ({
        settings: { ...state.settings, ...patch },
      }));
      writeCachedUiPrefs(get().settings);
      persistIfGuest();

      if (get().authUser) {
        fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(get().settings),
        }).catch(console.error);
      }
    },

    recordAiInteraction: (entry) => {
      if (!get().aiMemory.enabled) return;
      const cleanTranscript = entry.transcript.trim();
      const cleanReply = entry.reply.trim();
      if (!cleanTranscript && !cleanReply) return;

      const item: AiHistoryEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        transcript: cleanTranscript,
        reply: cleanReply,
        actionSummary: entry.actionSummary,
      };
      set((state) => ({
        aiMemory: {
          ...state.aiMemory,
          recentHistory: [item, ...state.aiMemory.recentHistory].slice(0, 18),
        },
      }));
      persistIfGuest();
      syncAiMemoryToServer();
    },

    applyAiMemoryPatch: (factsToSave, factsToForget = []) => {
      if (!get().aiMemory.enabled) return;
      if (factsToSave.length === 0 && factsToForget.length === 0) return;

      const forgetNorm = new Set(
        factsToForget.map((f) => f.trim().toLowerCase()).filter(Boolean)
      );

      set((state) => {
        let nextFacts = state.aiMemory.learnedFacts.filter(
          (existing) => !forgetNorm.has(existing.trim().toLowerCase())
        );
        const existingLower = new Set(
          nextFacts.map((f) => f.trim().toLowerCase())
        );

        for (const raw of factsToSave) {
          const clean = raw.trim();
          if (!clean) continue;
          const lower = clean.toLowerCase();
          if (!existingLower.has(lower)) {
            nextFacts = [clean, ...nextFacts];
            existingLower.add(lower);
          }
        }

        return {
          aiMemory: {
            ...state.aiMemory,
            learnedFacts: nextFacts.slice(0, 25),
          },
        };
      });
      persistIfGuest();
      syncAiMemoryToServer();
    },

    removeAiMemoryFact: (fact) => {
      set((state) => ({
        aiMemory: {
          ...state.aiMemory,
          learnedFacts: state.aiMemory.learnedFacts.filter((f) => f !== fact),
        },
      }));
      persistIfGuest();
      syncAiMemoryToServer();
    },

    setAiMemoryEnabled: (enabled) => {
      set((state) => ({
        aiMemory: {
          ...state.aiMemory,
          enabled,
        },
      }));
      persistIfGuest();
      syncAiMemoryToServer();
    },

    clearAiMemory: () => {
      set((state) => ({
        aiMemory: {
          ...state.aiMemory,
          learnedFacts: [],
          recentHistory: [],
        },
      }));
      persistIfGuest();
      syncAiMemoryToServer();
    },

    loadSampleData: async () => {
      const sample = createSampleData();
      set({
        plans: sample.plans,
        notes: sample.notes,
        links: sample.links,
      });
      persistIfGuest();

      if (get().authUser) {
        await Promise.all([
          ...sample.plans.map((p) =>
            fetch("/api/plans", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(p),
            }).catch(console.error)
          ),
          ...sample.notes.map((n) =>
            fetch("/api/notes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(n),
            }).catch(console.error)
          ),
          ...sample.links.map((l) =>
            fetch("/api/links", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(l),
            }).catch(console.error)
          ),
        ]);
      }
    },

    clearAllData: async () => {
      const { plans, notes, links, authUser } = get();
      set({ plans: [], notes: [], links: [] });
      persistIfGuest();

      if (authUser) {
        await Promise.all([
          ...plans.map((p) => fetch(`/api/plans/${p.id}`, { method: "DELETE" })),
          ...notes.map((n) => fetch(`/api/notes/${n.id}`, { method: "DELETE" })),
          ...links.map((l) => fetch(`/api/links/${l.id}`, { method: "DELETE" })),
        ]).catch(console.error);
      }
    },

    importJsonData: (raw) => {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return false;
        set({
          plans: Array.isArray(parsed.plans) ? parsed.plans : get().plans,
          notes: Array.isArray(parsed.notes) ? parsed.notes : get().notes,
          links: Array.isArray(parsed.links) ? parsed.links : get().links,
          settings: parsed.settings
            ? { ...DEFAULT_SETTINGS, ...parsed.settings }
            : get().settings,
          aiMemory: parsed.aiMemory
            ? {
                enabled: parsed.aiMemory.enabled ?? true,
                learnedFacts: Array.isArray(parsed.aiMemory.learnedFacts)
                  ? parsed.aiMemory.learnedFacts
                  : [],
                recentHistory: Array.isArray(parsed.aiMemory.recentHistory)
                  ? parsed.aiMemory.recentHistory
                  : [],
              }
            : get().aiMemory,
        });
        persistIfGuest();
        return true;
      } catch {
        return false;
      }
    },
  };
});
