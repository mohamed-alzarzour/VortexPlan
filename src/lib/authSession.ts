import { cookies } from "next/headers";
import {
  deleteSession,
  ensureAdminSeeded,
  getSessionWithUser,
  type StoredUserRecord,
} from "@/lib/dataStore";

export const SESSION_COOKIE_NAME = "vortex_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function setSessionCookie(
  token: string,
  expiresAt: Date
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentSession(): Promise<{
  user: StoredUserRecord;
  token: string;
} | null> {
  await ensureAdminSeeded();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await getSessionWithUser(token);
  if (!session) return null;

  // Immediately reject banned users & revoke session
  if (session.user.isBanned) {
    await deleteSession(token);
    return null;
  }

  return { user: session.user, token };
}
