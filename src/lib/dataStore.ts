import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  emailVerificationTokens,
  notes,
  plans,
  quickLinks,
  sessions,
  userAiMemory,
  users,
  userSettings,
} from "@/db/schema";
import { hashPassword } from "@/lib/cryptoAuth";
import {
  DEFAULT_AI_MEMORY,
  DEFAULT_SETTINGS,
  type AdminUserSummary,
  type AiHistoryEntry,
  type AiMemoryState,
  type AuthUser,
  type NoteItem,
  type Plan,
  type QuickLinkItem,
  type UserRole,
  type VortexSettings,
} from "@/types/vortex";

export interface StoredUserRecord {
  id: string;
  name: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  birthdate: string | null;
  emailVerified: boolean;
  passwordHash: string;
  role: UserRole;
  isBanned: boolean;
  banReason: string | null;
  geminiApiKeyEnc: string | null;
  geminiKeyLast4: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

interface StoredVerificationTokenRecord {
  token: string;
  userId: string;
  email: string;
  expiresAt: string;
  createdAt: string;
}

interface StoredSessionRecord {
  token: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

interface LocalDbFile {
  users: StoredUserRecord[];
  sessions: StoredSessionRecord[];
  verificationTokens: StoredVerificationTokenRecord[];
  plans: Array<Plan & { userId: string }>;
  notes: Array<NoteItem & { userId: string }>;
  links: Array<QuickLinkItem & { userId: string }>;
  settings: Record<string, VortexSettings>;
  aiMemory: Record<string, AiMemoryState>;
}

const LOCAL_DB_PATH = path.join(process.cwd(), ".data", "vortexplan-dev.json");

function readLocalDb(): LocalDbFile {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalDbFile>;
      return {
        users: Array.isArray(parsed.users)
          ? parsed.users.map((u) => ({
              ...u,
              avatarUrl: u.avatarUrl ?? null,
              birthdate: u.birthdate ?? null,
              emailVerified:
                typeof u.emailVerified === "boolean" ? u.emailVerified : true,
            }))
          : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        verificationTokens: Array.isArray(parsed.verificationTokens)
          ? parsed.verificationTokens
          : [],
        plans: Array.isArray(parsed.plans) ? parsed.plans : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        links: Array.isArray(parsed.links) ? parsed.links : [],
        settings: parsed.settings && typeof parsed.settings === "object" ? parsed.settings : {},
        aiMemory: parsed.aiMemory && typeof parsed.aiMemory === "object" ? parsed.aiMemory : {},
      };
    }
  } catch (err) {
    console.error("Failed reading local dev store:", err);
  }
  return {
    users: [],
    sessions: [],
    verificationTokens: [],
    plans: [],
    notes: [],
    links: [],
    settings: {},
    aiMemory: {},
  };
}

function writeLocalDb(data: LocalDbFile): void {
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${LOCAL_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, LOCAL_DB_PATH);
}

export function toPublicAuthUser(u: StoredUserRecord): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    username: u.username,
    avatarUrl: u.avatarUrl ?? null,
    birthdate: u.birthdate ?? null,
    emailVerified: Boolean(u.emailVerified),
    role: u.role,
    isBanned: u.isBanned,
    hasGeminiKey: Boolean(u.geminiApiKeyEnc),
    geminiKeyLast4: u.geminiKeyLast4,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

export function toAdminUserSummary(u: StoredUserRecord): AdminUserSummary {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    username: u.username,
    avatarUrl: u.avatarUrl ?? null,
    emailVerified: Boolean(u.emailVerified),
    role: u.role,
    isBanned: u.isBanned,
    banReason: u.banReason,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

function rowToStoredUser(r: typeof users.$inferSelect): StoredUserRecord {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    username: r.username ?? null,
    avatarUrl: r.avatarUrl ?? null,
    birthdate: r.birthdate ?? null,
    emailVerified: Boolean(r.emailVerified),
    passwordHash: r.passwordHash,
    role: r.role === "admin" ? "admin" : "user",
    isBanned: Boolean(r.isBanned),
    banReason: r.banReason ?? null,
    geminiApiKeyEnc: r.geminiApiKeyEnc ?? null,
    geminiKeyLast4: r.geminiKeyLast4 ?? null,
    createdAt: r.createdAt.toISOString(),
    lastLoginAt: r.lastLoginAt ? r.lastLoginAt.toISOString() : null,
  };
}

let adminSeedChecked = false;

/**
 * Ensures the configured ADMIN_EMAIL account exists with role="admin".
 */
export async function ensureAdminSeeded(): Promise<void> {
  if (adminSeedChecked) return;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    adminSeedChecked = true;
    return;
  }

  try {
    const existing = await findUserByEmail(adminEmail);
    if (!existing) {
      await createUser({
        name: "Eng. Mohamed Alzarzour",
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
        role: "admin",
        emailVerified: true,
      });
    }
    adminSeedChecked = true;
  } catch (err) {
    console.error("ensureAdminSeeded failed:", err);
  }
}

/* ============================================================================
   USERS & AUTH
   ============================================================================ */
export async function findUserByEmail(
  rawEmail: string
): Promise<StoredUserRecord | null> {
  const email = rawEmail.trim().toLowerCase();
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return row ? rowToStoredUser(row) : null;
  }

  const local = readLocalDb();
  return local.users.find((u) => u.email.toLowerCase() === email) ?? null;
}

export async function findUserById(id: string): Promise<StoredUserRecord | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ? rowToStoredUser(row) : null;
  }

  const local = readLocalDb();
  return local.users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
  username?: string | null;
  emailVerified?: boolean;
}): Promise<StoredUserRecord> {
  const id = crypto.randomUUID();
  const now = new Date();
  const email = input.email.trim().toLowerCase();
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const role: UserRole =
    input.role ?? (configuredAdmin && email === configuredAdmin ? "admin" : "user");
  const emailVerified = Boolean(input.emailVerified);

  if (isDatabaseConfigured()) {
    const db = getDb();
    const [created] = await db
      .insert(users)
      .values({
        id,
        name: input.name.trim(),
        email,
        username: input.username?.trim() || null,
        avatarUrl: null,
        birthdate: null,
        emailVerified,
        passwordHash: input.passwordHash,
        role,
        isBanned: false,
        banReason: null,
        geminiApiKeyEnc: null,
        geminiKeyLast4: null,
        createdAt: now,
        lastLoginAt: now,
      })
      .returning();
    return rowToStoredUser(created);
  }

  const local = readLocalDb();
  const rec: StoredUserRecord = {
    id,
    name: input.name.trim(),
    email,
    username: input.username?.trim() || null,
    avatarUrl: null,
    birthdate: null,
    emailVerified,
    passwordHash: input.passwordHash,
    role,
    isBanned: false,
    banReason: null,
    geminiApiKeyEnc: null,
    geminiKeyLast4: null,
    createdAt: now.toISOString(),
    lastLoginAt: now.toISOString(),
  };
  local.users.push(rec);
  writeLocalDb(local);
  return rec;
}

export async function updateUserProfile(
  userId: string,
  patch: {
    name?: string;
    email?: string;
    birthdate?: string | null;
    avatarUrl?: string | null;
    emailVerified?: boolean;
  }
): Promise<StoredUserRecord | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const dbPatch: Record<string, unknown> = {};
    if (typeof patch.name === "string" && patch.name.trim())
      dbPatch.name = patch.name.trim();
    if (typeof patch.email === "string" && patch.email.trim())
      dbPatch.email = patch.email.trim().toLowerCase();
    if ("birthdate" in patch) dbPatch.birthdate = patch.birthdate || null;
    if ("avatarUrl" in patch) dbPatch.avatarUrl = patch.avatarUrl || null;
    if (typeof patch.emailVerified === "boolean")
      dbPatch.emailVerified = patch.emailVerified;

    const [updated] = await db
      .update(users)
      .set(dbPatch)
      .where(eq(users.id, userId))
      .returning();
    return updated ? rowToStoredUser(updated) : null;
  }

  const local = readLocalDb();
  const u = local.users.find((x) => x.id === userId);
  if (!u) return null;
  if (typeof patch.name === "string" && patch.name.trim())
    u.name = patch.name.trim();
  if (typeof patch.email === "string" && patch.email.trim())
    u.email = patch.email.trim().toLowerCase();
  if ("birthdate" in patch) u.birthdate = patch.birthdate || null;
  if ("avatarUrl" in patch) u.avatarUrl = patch.avatarUrl || null;
  if (typeof patch.emailVerified === "boolean")
    u.emailVerified = patch.emailVerified;
  writeLocalDb(local);
  return u;
}

export async function updateUserOwnPassword(
  userId: string,
  newPasswordHash: string
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({ passwordHash: newPasswordHash })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return Boolean(updated);
  }
  const local = readLocalDb();
  const u = local.users.find((x) => x.id === userId);
  if (!u) return false;
  u.passwordHash = newPasswordHash;
  writeLocalDb(local);
  return true;
}

/* ============================================================================
   EMAIL VERIFICATION TOKENS (24h expiry)
   ============================================================================ */
export async function createEmailVerificationToken(
  userId: string,
  email: string
): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const cleanEmail = email.trim().toLowerCase();

  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .delete(emailVerificationTokens)
      .where(eq(emailVerificationTokens.userId, userId));
    await db.insert(emailVerificationTokens).values({
      token,
      userId,
      email: cleanEmail,
      expiresAt,
      createdAt: new Date(),
    });
    return { token, expiresAt };
  }

  const local = readLocalDb();
  local.verificationTokens = local.verificationTokens.filter(
    (t) => t.userId !== userId && new Date(t.expiresAt).getTime() > Date.now()
  );
  local.verificationTokens.push({
    token,
    userId,
    email: cleanEmail,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  });
  writeLocalDb(local);
  return { token, expiresAt };
}

export async function consumeEmailVerificationToken(
  token: string
): Promise<StoredUserRecord | null> {
  const clean = token.trim();
  if (!clean) return null;

  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .select()
      .from(emailVerificationTokens)
      .where(eq(emailVerificationTokens.token, clean))
      .limit(1);
    if (!row) return null;
    await db
      .delete(emailVerificationTokens)
      .where(eq(emailVerificationTokens.token, clean));
    if (row.expiresAt.getTime() <= Date.now()) return null;

    const [updated] = await db
      .update(users)
      .set({ emailVerified: true, email: row.email })
      .where(eq(users.id, row.userId))
      .returning();
    return updated ? rowToStoredUser(updated) : null;
  }

  const local = readLocalDb();
  const idx = local.verificationTokens.findIndex((t) => t.token === clean);
  if (idx < 0) return null;
  const tok = local.verificationTokens[idx];
  local.verificationTokens.splice(idx, 1);

  if (new Date(tok.expiresAt).getTime() <= Date.now()) {
    writeLocalDb(local);
    return null;
  }

  const u = local.users.find((x) => x.id === tok.userId);
  if (!u) {
    writeLocalDb(local);
    return null;
  }
  u.emailVerified = true;
  u.email = tok.email;
  writeLocalDb(local);
  return u;
}

export async function touchUserLogin(userId: string): Promise<void> {
  const now = new Date();
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db.update(users).set({ lastLoginAt: now }).where(eq(users.id, userId));
    return;
  }
  const local = readLocalDb();
  const u = local.users.find((x) => x.id === userId);
  if (u) {
    u.lastLoginAt = now.toISOString();
    writeLocalDb(local);
  }
}

/* ============================================================================
   SESSIONS
   ============================================================================ */
export async function createSession(
  userId: string,
  token: string,
  expiresAt: Date
): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db.insert(sessions).values({
      token,
      userId,
      expiresAt,
      createdAt: new Date(),
    });
    return;
  }

  const local = readLocalDb();
  const nowMs = Date.now();
  // Prune expired sessions lazily
  local.sessions = local.sessions.filter(
    (s) => new Date(s.expiresAt).getTime() > nowMs
  );
  local.sessions.push({
    token,
    userId,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  });
  writeLocalDb(local);
}

export async function getSessionWithUser(
  token: string
): Promise<{ user: StoredUserRecord; expiresAt: string } | null> {
  if (!token) return null;

  if (isDatabaseConfigured()) {
    const db = getDb();
    const [sess] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.token, token))
      .limit(1);
    if (!sess) return null;
    if (sess.expiresAt.getTime() <= Date.now()) {
      await db.delete(sessions).where(eq(sessions.token, token));
      return null;
    }
    const user = await findUserById(sess.userId);
    if (!user) return null;
    return { user, expiresAt: sess.expiresAt.toISOString() };
  }

  const local = readLocalDb();
  const sess = local.sessions.find((s) => s.token === token);
  if (!sess) return null;
  if (new Date(sess.expiresAt).getTime() <= Date.now()) {
    local.sessions = local.sessions.filter((s) => s.token !== token);
    writeLocalDb(local);
    return null;
  }
  const user = local.users.find((u) => u.id === sess.userId);
  if (!user) return null;
  return { user, expiresAt: sess.expiresAt };
}

export async function deleteSession(token: string): Promise<void> {
  if (!token) return;
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.token, token));
    return;
  }
  const local = readLocalDb();
  local.sessions = local.sessions.filter((s) => s.token !== token);
  writeLocalDb(local);
}

export async function deleteAllUserSessions(userId: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.userId, userId));
    return;
  }
  const local = readLocalDb();
  local.sessions = local.sessions.filter((s) => s.userId !== userId);
  writeLocalDb(local);
}

/* ============================================================================
   PRIVACY-RESPECTING ADMIN OPERATIONS (Account Metadata ONLY)
   ============================================================================ */
export async function listUsersForAdmin(): Promise<AdminUserSummary[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        username: users.username,
        avatarUrl: users.avatarUrl,
        emailVerified: users.emailVerified,
        role: users.role,
        isBanned: users.isBanned,
        banReason: users.banReason,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      username: r.username ?? null,
      avatarUrl: r.avatarUrl ?? null,
      emailVerified: Boolean(r.emailVerified),
      role: r.role === "admin" ? "admin" : "user",
      isBanned: Boolean(r.isBanned),
      banReason: r.banReason ?? null,
      createdAt: r.createdAt.toISOString(),
      lastLoginAt: r.lastLoginAt ? r.lastLoginAt.toISOString() : null,
    }));
  }

  const local = readLocalDb();
  return [...local.users]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(toAdminUserSummary);
}

export async function adminUpdateUserPassword(
  userId: string,
  newPasswordHash: string
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({ passwordHash: newPasswordHash })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    if (!updated) return false;
    await deleteAllUserSessions(userId);
    return true;
  }

  const local = readLocalDb();
  const u = local.users.find((x) => x.id === userId);
  if (!u) return false;
  u.passwordHash = newPasswordHash;
  local.sessions = local.sessions.filter((s) => s.userId !== userId);
  writeLocalDb(local);
  return true;
}

export async function adminSetUserBan(
  userId: string,
  isBanned: boolean,
  banReason: string | null
): Promise<AdminUserSummary | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({
        isBanned,
        banReason: isBanned ? banReason?.trim() || null : null,
      })
      .where(eq(users.id, userId))
      .returning();
    if (!updated) return null;
    if (isBanned) {
      await deleteAllUserSessions(userId);
    }
    return toAdminUserSummary(rowToStoredUser(updated));
  }

  const local = readLocalDb();
  const u = local.users.find((x) => x.id === userId);
  if (!u) return null;
  u.isBanned = isBanned;
  u.banReason = isBanned ? banReason?.trim() || null : null;
  if (isBanned) {
    local.sessions = local.sessions.filter((s) => s.userId !== userId);
  }
  writeLocalDb(local);
  return toAdminUserSummary(u);
}

export async function adminDeleteUser(userId: string): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const deleted = await db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return deleted.length > 0;
  }

  const local = readLocalDb();
  const before = local.users.length;
  local.users = local.users.filter((u) => u.id !== userId);
  if (local.users.length === before) return false;
  local.sessions = local.sessions.filter((s) => s.userId !== userId);
  local.plans = local.plans.filter((p) => p.userId !== userId);
  local.notes = local.notes.filter((n) => n.userId !== userId);
  local.links = local.links.filter((l) => l.userId !== userId);
  delete local.settings[userId];
  delete local.aiMemory[userId];
  writeLocalDb(local);
  return true;
}

/* ============================================================================
   PER-USER ENCRYPTED GEMINI API KEY (BYOK)
   ============================================================================ */
export async function saveUserGeminiKey(
  userId: string,
  encryptedKey: string | null,
  last4: string | null
): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .update(users)
      .set({ geminiApiKeyEnc: encryptedKey, geminiKeyLast4: last4 })
      .where(eq(users.id, userId));
    return;
  }

  const local = readLocalDb();
  const u = local.users.find((x) => x.id === userId);
  if (u) {
    u.geminiApiKeyEnc = encryptedKey;
    u.geminiKeyLast4 = last4;
    writeLocalDb(local);
  }
}

/* ============================================================================
   PER-USER WORKSPACE DATA (Strictly Scoped by userId)
   ============================================================================ */
export async function getUserWorkspace(userId: string): Promise<{
  plans: Plan[];
  notes: NoteItem[];
  links: QuickLinkItem[];
  settings: VortexSettings | null;
  aiMemory: AiMemoryState | null;
}> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [planRows, noteRows, linkRows, settingsRows, memRows] = await Promise.all([
      db
        .select()
        .from(plans)
        .where(eq(plans.userId, userId))
        .orderBy(asc(plans.startTime), desc(plans.createdAt)),
      db
        .select()
        .from(notes)
        .where(eq(notes.userId, userId))
        .orderBy(desc(notes.pinned), desc(notes.createdAt)),
      db
        .select()
        .from(quickLinks)
        .where(eq(quickLinks.userId, userId))
        .orderBy(desc(quickLinks.createdAt)),
      db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
      db
        .select()
        .from(userAiMemory)
        .where(eq(userAiMemory.userId, userId))
        .limit(1),
    ]);

    let parsedMemory: AiMemoryState | null = null;
    if (memRows[0]) {
      let learnedFacts: string[] = [];
      let recentHistory: AiHistoryEntry[] = [];
      try {
        learnedFacts = JSON.parse(memRows[0].learnedFactsJson) as string[];
      } catch {
        learnedFacts = [];
      }
      try {
        recentHistory = JSON.parse(memRows[0].recentHistoryJson) as AiHistoryEntry[];
      } catch {
        recentHistory = [];
      }
      parsedMemory = {
        enabled: Boolean(memRows[0].enabled),
        learnedFacts: Array.isArray(learnedFacts) ? learnedFacts : [],
        recentHistory: Array.isArray(recentHistory) ? recentHistory : [],
      };
    }

    return {
      plans: planRows.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        startTime: p.startTime ? p.startTime.toISOString() : null,
        endTime: p.endTime ? p.endTime.toISOString() : null,
        isReminder: Boolean(p.isReminder),
        color: p.color,
        category: p.category as Plan["category"],
        priority: p.priority as Plan["priority"],
        status: p.status as Plan["status"],
        allowOverlap: Boolean(p.allowOverlap),
        completedAt: p.completedAt ? p.completedAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      notes: noteRows.map((n) => ({
        id: n.id,
        content: n.content,
        color: n.color,
        pinned: Boolean(n.pinned),
        createdAt: n.createdAt.toISOString(),
      })),
      links: linkRows.map((l) => ({
        id: l.id,
        title: l.title,
        url: l.url,
        createdAt: l.createdAt.toISOString(),
      })),
      settings: settingsRows[0]
        ? {
            language: (settingsRows[0].language as VortexSettings["language"]) || DEFAULT_SETTINGS.language,
            theme: (settingsRows[0].theme as VortexSettings["theme"]) || DEFAULT_SETTINGS.theme,
            palette: (settingsRows[0].palette as VortexSettings["palette"]) || DEFAULT_SETTINGS.palette,
            vortexMode: (settingsRows[0].vortexMode as VortexSettings["vortexMode"]) || DEFAULT_SETTINGS.vortexMode,
            vortexDays: settingsRows[0].vortexDays ?? DEFAULT_SETTINGS.vortexDays,
            birthdate: settingsRows[0].birthdate ?? "",
          }
        : null,
      aiMemory: parsedMemory,
    };
  }

  const local = readLocalDb();
  return {
    plans: local.plans
      .filter((p) => p.userId === userId)
      .map((p) => {
        const { userId: _uid, ...rest } = p;
        void _uid;
        return rest;
      }),
    notes: local.notes
      .filter((n) => n.userId === userId)
      .map((n) => {
        const { userId: _uid, ...rest } = n;
        void _uid;
        return rest;
      }),
    links: local.links
      .filter((l) => l.userId === userId)
      .map((l) => {
        const { userId: _uid, ...rest } = l;
        void _uid;
        return rest;
      }),
    settings: local.settings[userId] ?? null,
    aiMemory: local.aiMemory[userId] ?? null,
  };
}

export async function upsertUserPlan(userId: string, body: Record<string, unknown>): Promise<Plan> {
  const now = new Date();
  const id = typeof body.id === "string" && body.id ? body.id : crypto.randomUUID();
  const planObj: Plan = {
    id,
    title: String(body.title || "").trim(),
    description: String(body.description || ""),
    startTime: body.startTime ? new Date(String(body.startTime)).toISOString() : null,
    endTime: body.endTime ? new Date(String(body.endTime)).toISOString() : null,
    isReminder: Boolean(body.isReminder),
    color: String(body.color || "#38bdf8"),
    category: (String(body.category || "work") as Plan["category"]),
    priority: (String(body.priority || "medium") as Plan["priority"]),
    status: (String(body.status || "pending") as Plan["status"]),
    allowOverlap: Boolean(body.allowOverlap),
    completedAt: body.completedAt ? new Date(String(body.completedAt)).toISOString() : null,
    createdAt: body.createdAt ? new Date(String(body.createdAt)).toISOString() : now.toISOString(),
    updatedAt: now.toISOString(),
  };

  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .insert(plans)
      .values({
        id: planObj.id,
        userId,
        title: planObj.title,
        description: planObj.description,
        startTime: planObj.startTime ? new Date(planObj.startTime) : null,
        endTime: planObj.endTime ? new Date(planObj.endTime) : null,
        isReminder: Boolean(planObj.isReminder),
        color: planObj.color,
        category: planObj.category,
        priority: planObj.priority,
        status: planObj.status,
        allowOverlap: planObj.allowOverlap,
        completedAt: planObj.completedAt ? new Date(planObj.completedAt) : null,
        createdAt: new Date(planObj.createdAt),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: plans.id,
        set: {
          title: planObj.title,
          description: planObj.description,
          startTime: planObj.startTime ? new Date(planObj.startTime) : null,
          endTime: planObj.endTime ? new Date(planObj.endTime) : null,
          isReminder: Boolean(planObj.isReminder),
          color: planObj.color,
          category: planObj.category,
          priority: planObj.priority,
          status: planObj.status,
          allowOverlap: planObj.allowOverlap,
          completedAt: planObj.completedAt ? new Date(planObj.completedAt) : null,
          updatedAt: now,
        },
      });
    return planObj;
  }

  const local = readLocalDb();
  const idx = local.plans.findIndex((p) => p.id === id && p.userId === userId);
  if (idx >= 0) {
    local.plans[idx] = { ...planObj, userId };
  } else {
    local.plans.push({ ...planObj, userId });
  }
  writeLocalDb(local);
  return planObj;
}

export async function updateUserPlan(
  userId: string,
  planId: string,
  body: Record<string, unknown>
): Promise<boolean> {
  const now = new Date();
  if (isDatabaseConfigured()) {
    const db = getDb();
    const patch: Record<string, unknown> = { updatedAt: now };
    if ("title" in body) patch.title = String(body.title || "").trim();
    if ("description" in body) patch.description = String(body.description || "");
    if ("startTime" in body)
      patch.startTime = body.startTime ? new Date(String(body.startTime)) : null;
    if ("endTime" in body)
      patch.endTime = body.endTime ? new Date(String(body.endTime)) : null;
    if ("isReminder" in body) patch.isReminder = Boolean(body.isReminder);
    if ("color" in body) patch.color = String(body.color);
    if ("category" in body) patch.category = String(body.category);
    if ("priority" in body) patch.priority = String(body.priority);
    if ("status" in body) patch.status = String(body.status);
    if ("allowOverlap" in body) patch.allowOverlap = Boolean(body.allowOverlap);
    if ("completedAt" in body)
      patch.completedAt = body.completedAt ? new Date(String(body.completedAt)) : null;

    const updated = await db
      .update(plans)
      .set(patch)
      .where(and(eq(plans.id, planId), eq(plans.userId, userId)))
      .returning({ id: plans.id });
    return updated.length > 0;
  }

  const local = readLocalDb();
  const item = local.plans.find((p) => p.id === planId && p.userId === userId);
  if (!item) return false;
  if ("title" in body) item.title = String(body.title || "").trim();
  if ("description" in body) item.description = String(body.description || "");
  if ("startTime" in body)
    item.startTime = body.startTime ? new Date(String(body.startTime)).toISOString() : null;
  if ("endTime" in body)
    item.endTime = body.endTime ? new Date(String(body.endTime)).toISOString() : null;
  if ("isReminder" in body) item.isReminder = Boolean(body.isReminder);
  if ("color" in body) item.color = String(body.color);
  if ("category" in body) item.category = String(body.category) as Plan["category"];
  if ("priority" in body) item.priority = String(body.priority) as Plan["priority"];
  if ("status" in body) item.status = String(body.status) as Plan["status"];
  if ("allowOverlap" in body) item.allowOverlap = Boolean(body.allowOverlap);
  if ("completedAt" in body)
    item.completedAt = body.completedAt ? new Date(String(body.completedAt)).toISOString() : null;
  item.updatedAt = now.toISOString();
  writeLocalDb(local);
  return true;
}

export async function deleteUserPlan(userId: string, planId: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .delete(plans)
      .where(and(eq(plans.id, planId), eq(plans.userId, userId)));
    return;
  }
  const local = readLocalDb();
  local.plans = local.plans.filter((p) => !(p.id === planId && p.userId === userId));
  writeLocalDb(local);
}

export async function upsertUserNote(userId: string, body: Record<string, unknown>): Promise<NoteItem> {
  const id = typeof body.id === "string" && body.id ? body.id : crypto.randomUUID();
  const createdAt = body.createdAt ? new Date(String(body.createdAt)) : new Date();
  const noteObj: NoteItem = {
    id,
    content: String(body.content || "").trim(),
    color: String(body.color || "#38bdf8"),
    pinned: Boolean(body.pinned),
    createdAt: createdAt.toISOString(),
  };

  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .insert(notes)
      .values({
        id: noteObj.id,
        userId,
        content: noteObj.content,
        color: noteObj.color,
        pinned: noteObj.pinned,
        createdAt,
      })
      .onConflictDoUpdate({
        target: notes.id,
        set: {
          content: noteObj.content,
          color: noteObj.color,
          pinned: noteObj.pinned,
        },
      });
    return noteObj;
  }

  const local = readLocalDb();
  const idx = local.notes.findIndex((n) => n.id === id && n.userId === userId);
  if (idx >= 0) local.notes[idx] = { ...noteObj, userId };
  else local.notes.unshift({ ...noteObj, userId });
  writeLocalDb(local);
  return noteObj;
}

export async function updateUserNote(
  userId: string,
  noteId: string,
  body: Record<string, unknown>
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const patch: Record<string, unknown> = {};
    if (typeof body.content === "string" && body.content.trim())
      patch.content = body.content.trim();
    if (typeof body.color === "string" && body.color.trim())
      patch.color = body.color.trim();
    if (typeof body.pinned === "boolean") patch.pinned = body.pinned;
    if (Object.keys(patch).length === 0) return false;
    const updated = await db
      .update(notes)
      .set(patch)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
      .returning({ id: notes.id });
    return updated.length > 0;
  }

  const local = readLocalDb();
  const n = local.notes.find((x) => x.id === noteId && x.userId === userId);
  if (!n) return false;
  if (typeof body.content === "string" && body.content.trim())
    n.content = body.content.trim();
  if (typeof body.color === "string" && body.color.trim())
    n.color = body.color.trim();
  if (typeof body.pinned === "boolean") n.pinned = body.pinned;
  writeLocalDb(local);
  return true;
}

export async function deleteUserNote(userId: string, noteId: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .delete(notes)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)));
    return;
  }
  const local = readLocalDb();
  local.notes = local.notes.filter((n) => !(n.id === noteId && n.userId === userId));
  writeLocalDb(local);
}

export async function upsertUserLink(userId: string, body: Record<string, unknown>): Promise<QuickLinkItem> {
  const id = typeof body.id === "string" && body.id ? body.id : crypto.randomUUID();
  const createdAt = body.createdAt ? new Date(String(body.createdAt)) : new Date();
  let cleanUrl = String(body.url || "").trim();
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;

  const linkObj: QuickLinkItem = {
    id,
    title: String(body.title || "").trim(),
    url: cleanUrl,
    createdAt: createdAt.toISOString(),
  };

  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .insert(quickLinks)
      .values({
        id: linkObj.id,
        userId,
        title: linkObj.title,
        url: linkObj.url,
        createdAt,
      })
      .onConflictDoUpdate({
        target: quickLinks.id,
        set: {
          title: linkObj.title,
          url: linkObj.url,
        },
      });
    return linkObj;
  }

  const local = readLocalDb();
  const idx = local.links.findIndex((l) => l.id === id && l.userId === userId);
  if (idx >= 0) local.links[idx] = { ...linkObj, userId };
  else local.links.unshift({ ...linkObj, userId });
  writeLocalDb(local);
  return linkObj;
}

export async function updateUserLink(
  userId: string,
  linkId: string,
  body: Record<string, unknown>
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const patch: Record<string, unknown> = {};
    if (typeof body.title === "string" && body.title.trim())
      patch.title = body.title.trim();
    if (typeof body.url === "string" && body.url.trim()) {
      let cleanUrl = body.url.trim();
      if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;
      patch.url = cleanUrl;
    }
    if (Object.keys(patch).length === 0) return false;
    const updated = await db
      .update(quickLinks)
      .set(patch)
      .where(and(eq(quickLinks.id, linkId), eq(quickLinks.userId, userId)))
      .returning({ id: quickLinks.id });
    return updated.length > 0;
  }

  const local = readLocalDb();
  const l = local.links.find((x) => x.id === linkId && x.userId === userId);
  if (!l) return false;
  if (typeof body.title === "string" && body.title.trim())
    l.title = body.title.trim();
  if (typeof body.url === "string" && body.url.trim()) {
    let cleanUrl = body.url.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;
    l.url = cleanUrl;
  }
  writeLocalDb(local);
  return true;
}

export async function deleteUserLink(userId: string, linkId: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .delete(quickLinks)
      .where(and(eq(quickLinks.id, linkId), eq(quickLinks.userId, userId)));
    return;
  }
  const local = readLocalDb();
  local.links = local.links.filter((l) => !(l.id === linkId && l.userId === userId));
  writeLocalDb(local);
}

export async function saveUserSettings(
  userId: string,
  settings: VortexSettings
): Promise<void> {
  const now = new Date();
  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .insert(userSettings)
      .values({
        userId,
        language: settings.language,
        theme: settings.theme,
        palette: settings.palette,
        vortexMode: settings.vortexMode,
        vortexDays: settings.vortexDays,
        birthdate: settings.birthdate || null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          language: settings.language,
          theme: settings.theme,
          palette: settings.palette,
          vortexMode: settings.vortexMode,
          vortexDays: settings.vortexDays,
          birthdate: settings.birthdate || null,
          updatedAt: now,
        },
      });
    return;
  }

  const local = readLocalDb();
  local.settings[userId] = settings;
  writeLocalDb(local);
}

export async function saveUserAiMemory(
  userId: string,
  memory: AiMemoryState
): Promise<void> {
  const safeMem: AiMemoryState = {
    enabled: Boolean(memory.enabled),
    learnedFacts: Array.isArray(memory.learnedFacts)
      ? memory.learnedFacts.slice(0, 25)
      : DEFAULT_AI_MEMORY.learnedFacts,
    recentHistory: Array.isArray(memory.recentHistory)
      ? memory.recentHistory.slice(0, 20)
      : DEFAULT_AI_MEMORY.recentHistory,
  };
  const now = new Date();

  if (isDatabaseConfigured()) {
    const db = getDb();
    await db
      .insert(userAiMemory)
      .values({
        userId,
        enabled: safeMem.enabled,
        learnedFactsJson: JSON.stringify(safeMem.learnedFacts),
        recentHistoryJson: JSON.stringify(safeMem.recentHistory),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userAiMemory.userId,
        set: {
          enabled: safeMem.enabled,
          learnedFactsJson: JSON.stringify(safeMem.learnedFacts),
          recentHistoryJson: JSON.stringify(safeMem.recentHistory),
          updatedAt: now,
        },
      });
    return;
  }

  const local = readLocalDb();
  local.aiMemory[userId] = safeMem;
  writeLocalDb(local);
}
