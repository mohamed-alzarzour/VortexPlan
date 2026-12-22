import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // Optional/nullable username reserved for future social or profile features
  username: text("username"),
  // Compressed 256x256 avatar data URL stored cleanly inside Neon PostgreSQL (zero paid S3 bucket required!)
  avatarUrl: text("avatar_url"),
  birthdate: text("birthdate"),
  emailVerified: boolean("email_verified").notNull().default(false),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // "user" | "admin"
  isBanned: boolean("is_banned").notNull().default(false),
  banReason: text("ban_reason"),
  // AES-256-GCM encrypted personal Gemini API key (BYOK)
  geminiApiKeyEnc: text("gemini_api_key_enc"),
  geminiKeyLast4: text("gemini_key_last4"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const emailVerificationTokens = pgTable("email_verification_tokens", {
  token: text("token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const plans = pgTable("plans", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  startTime: timestamp("start_time", { withTimezone: true }),
  endTime: timestamp("end_time", { withTimezone: true }),
  isReminder: boolean("is_reminder").notNull().default(false),
  color: text("color").notNull().default("#38bdf8"),
  category: text("category").notNull().default("work"),
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("pending"),
  allowOverlap: boolean("allow_overlap").notNull().default(false),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const notes = pgTable("notes", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  color: text("color").notNull().default("#38bdf8"),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const quickLinks = pgTable("quick_links", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  language: text("language").notNull().default("en"),
  theme: text("theme").notNull().default("dark"),
  palette: text("palette").notNull().default("swiss"),
  vortexMode: text("vortex_mode").notNull().default("2d"),
  vortexDays: integer("vortex_days").notNull().default(5),
  birthdate: text("birthdate"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const userAiMemory = pgTable("user_ai_memory", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(true),
  learnedFactsJson: text("learned_facts_json").notNull().default("[]"),
  recentHistoryJson: text("recent_history_json").notNull().default("[]"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type PlanRow = typeof plans.$inferSelect;
export type NoteRow = typeof notes.$inferSelect;
export type QuickLinkRow = typeof quickLinks.$inferSelect;
export type UserSettingsRow = typeof userSettings.$inferSelect;
export type UserAiMemoryRow = typeof userAiMemory.$inferSelect;
