import { verifyPassword, generateSessionToken } from "@/lib/cryptoAuth";
import {
  createSession,
  ensureAdminSeeded,
  findUserByEmail,
  toPublicAuthUser,
  touchUserLogin,
} from "@/lib/dataStore";
import {
  SESSION_MAX_AGE_SECONDS,
  setSessionCookie,
} from "@/lib/authSession";

export async function POST(request: Request) {
  try {
    await ensureAdminSeeded();
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return Response.json(
        { error: "MISSING_FIELDS", message: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return Response.json(
        { error: "INVALID_CREDENTIALS", message: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.isBanned) {
      return Response.json(
        {
          error: "ACCOUNT_BANNED",
          banReason: user.banReason,
          message: "This account has been suspended by an administrator.",
        },
        { status: 403 }
      );
    }

    if (!user.emailVerified) {
      return Response.json(
        {
          error: "EMAIL_NOT_VERIFIED",
          email: user.email,
          message: "Please verify your email address before signing in.",
        },
        { status: 403 }
      );
    }

    await touchUserLogin(user.id);
    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
    await createSession(user.id, token, expiresAt);
    await setSessionCookie(token, expiresAt);

    return Response.json({
      user: toPublicAuthUser({ ...user, lastLoginAt: new Date().toISOString() }),
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
