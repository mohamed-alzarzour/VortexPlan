import { generateSessionToken } from "@/lib/cryptoAuth";
import {
  consumeEmailVerificationToken,
  createSession,
  toPublicAuthUser,
  touchUserLogin,
} from "@/lib/dataStore";
import {
  SESSION_MAX_AGE_SECONDS,
  setSessionCookie,
} from "@/lib/authSession";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = String(body.token || "").trim();
    if (!token) {
      return Response.json(
        { error: "MISSING_TOKEN", message: "Verification token is missing." },
        { status: 400 }
      );
    }

    const user = await consumeEmailVerificationToken(token);
    if (!user) {
      return Response.json(
        {
          error: "INVALID_OR_EXPIRED_TOKEN",
          message: "This verification link is invalid or has expired.",
        },
        { status: 400 }
      );
    }

    if (user.isBanned) {
      return Response.json({ error: "ACCOUNT_BANNED" }, { status: 403 });
    }

    // Automatically sign the user in right after verifying their email!
    await touchUserLogin(user.id);
    const sessionToken = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
    await createSession(user.id, sessionToken, expiresAt);
    await setSessionCookie(sessionToken, expiresAt);

    return Response.json({
      verified: true,
      user: toPublicAuthUser(user),
    });
  } catch (error) {
    console.error("POST /api/auth/verify-email error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
