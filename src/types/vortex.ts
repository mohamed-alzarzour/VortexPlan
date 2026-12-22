export type Language = "en" | "ar" | "tr";
export type ThemeMode = "dark" | "light";
export type BrandPalette = "noir" | "nordic" | "swiss";
export type VortexMode = "2d" | "3d" | "blocks";
export type MainView = "vortex" | "todo" | "calendar" | "timeline";
export type PlanCategory =
  | "work"
  | "study"
  | "health"
  | "personal"
  | "meeting"
  | "focus"
  | "break";
export type PlanPriority = "low" | "medium" | "high" | "urgent";
export type PlanStatus = "pending" | "in_progress" | "completed";
export type StorageMode = "local" | "neon";
export type UserRole = "user" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  birthdate: string | null;
  emailVerified: boolean;
  role: UserRole;
  isBanned: boolean;
  hasGeminiKey: boolean;
  geminiKeyLast4: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

/**
 * Privacy-respecting Admin view of users:
 * Strictly exposes account metadata ONLY — never schedules, notes, links, AI memory, or API keys!
 */
export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  role: UserRole;
  isBanned: boolean;
  banReason: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface Plan {
  id: string;
  title: string;
  description: string;
  startTime: string | null;
  endTime: string | null;
  isReminder?: boolean;
  color: string;
  category: PlanCategory;
  priority: PlanPriority;
  status: PlanStatus;
  allowOverlap: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function isPlanReminder(plan: Pick<Plan, "isReminder" | "startTime" | "endTime">): boolean {
  if (plan.isReminder) return true;
  if (!plan.startTime) return false;
  if (!plan.endTime) return true;
  return new Date(plan.endTime).getTime() <= new Date(plan.startTime).getTime();
}

export interface AiHistoryEntry {
  id: string;
  timestamp: string;
  transcript: string;
  reply: string;
  actionSummary: string;
}

export interface AiMemoryState {
  enabled: boolean;
  learnedFacts: string[];
  recentHistory: AiHistoryEntry[];
}

export const DEFAULT_AI_MEMORY: AiMemoryState = {
  enabled: true,
  learnedFacts: [],
  recentHistory: [],
};

export interface NoteItem {
  id: string;
  content: string;
  color: string;
  pinned: boolean;
  createdAt: string;
}

export interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
  createdAt: string;
}

export interface VortexSettings {
  language: Language;
  theme: ThemeMode;
  palette: BrandPalette;
  vortexMode: VortexMode;
  vortexDays: number; // 1..30 days (default 5 for clean focused view)
  birthdate: string;
}

export interface ConflictDetail {
  plan: Plan;
  overlapStart: Date;
  overlapEnd: Date;
  overlapMinutes: number;
}

export interface PaletteMeta {
  id: BrandPalette;
  name: string;
  swatches: [string, string, string, string, string];
  accentDark: string;
  accentLight: string;
  secondaryDark: string;
  secondaryLight: string;
  bgDark: string;
  bgLight: string;
  cyclonePrimaryDark: string;
  cyclonePrimaryLight: string;
  cycloneMistDark: string;
  cycloneMistLight: string;
}

export const BRAND_PALETTES: Record<BrandPalette, PaletteMeta> = {
  noir: {
    id: "noir",
    name: "Noir Horology",
    swatches: ["#0B0B0D", "#16161B", "#E59A3D", "#5E9E8B", "#F5F2EB"],
    accentDark: "#E59A3D",
    accentLight: "#C77D20",
    secondaryDark: "#5E9E8B",
    secondaryLight: "#3F7D6B",
    bgDark: "#0B0B0D",
    bgLight: "#F5F2EB",
    cyclonePrimaryDark: "#E59A3D",
    cyclonePrimaryLight: "#C77D20",
    cycloneMistDark: "#8B7D68",
    cycloneMistLight: "#B8AA93",
  },
  nordic: {
    id: "nordic",
    name: "Nordic Abyss",
    swatches: ["#071117", "#10202B", "#2DD4BF", "#F47264", "#F2F7F8"],
    accentDark: "#2DD4BF",
    accentLight: "#0D9488",
    secondaryDark: "#F47264",
    secondaryLight: "#E05A4B",
    bgDark: "#071117",
    bgLight: "#F2F7F8",
    cyclonePrimaryDark: "#2DD4BF",
    cyclonePrimaryLight: "#0D9488",
    cycloneMistDark: "#3B6478",
    cycloneMistLight: "#8DAAB8",
  },
  swiss: {
    id: "swiss",
    name: "Swiss Kinetic",
    swatches: ["#0E0E10", "#F6F5F2", "#FF4D2D", "#2F6BFF", "#D6CEC2"],
    accentDark: "#FF4D2D",
    accentLight: "#E63E20",
    secondaryDark: "#2F6BFF",
    secondaryLight: "#2457D6",
    bgDark: "#0E0E10",
    bgLight: "#F6F5F2",
    cyclonePrimaryDark: "#FF4D2D",
    cyclonePrimaryLight: "#E63E20",
    cycloneMistDark: "#6E6E78",
    cycloneMistLight: "#ABA59C",
  },
};

export const CATEGORY_PRESETS: Record<
  PlanCategory,
  { color: string; bgSoft: string }
> = {
  work: { color: "#2F6BFF", bgSoft: "rgba(47, 107, 255, 0.14)" },
  focus: { color: "#FF4D2D", bgSoft: "rgba(255, 77, 45, 0.14)" },
  study: { color: "#8B5CF6", bgSoft: "rgba(139, 92, 246, 0.14)" },
  health: { color: "#2DD4BF", bgSoft: "rgba(45, 212, 191, 0.14)" },
  personal: { color: "#F47264", bgSoft: "rgba(244, 114, 100, 0.14)" },
  meeting: { color: "#E59A3D", bgSoft: "rgba(229, 154, 61, 0.14)" },
  break: { color: "#5E9E8B", bgSoft: "rgba(94, 158, 139, 0.14)" },
};

export const COLOR_SWATCHES = [
  "#FF4D2D", // signal vermilion
  "#E59A3D", // solar amber
  "#2DD4BF", // arctic teal
  "#5E9E8B", // sage mist
  "#2F6BFF", // cobalt pulse
  "#8B5CF6", // editorial violet
  "#F47264", // soft coral
  "#D97706", // warm bronze
  "#0EA5E9", // crisp sky
];

export const VORTEX_DAY_PRESETS = [1, 3, 5, 7, 14, 30] as const;

export const DEFAULT_SETTINGS: VortexSettings = {
  language: "en",
  theme: "dark",
  palette: "swiss",
  vortexMode: "2d",
  vortexDays: 5,
  birthdate: "",
};
