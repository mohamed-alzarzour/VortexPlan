import { hashPassword } from "@/lib/cryptoAuth";
import {
  createEmailVerificationToken,
  createUser,
  ensureAdminSeeded,
  findUserByEmail,
} from "@/lib/dataStore";
import { sendVerificationEmail } from "@/lib/emailService";
import type { Language } from "@/types/vortex";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  try {
    await ensureAdminSeeded();
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const language: Language =
      body.language === "ar" || body.language === "tr" ? body.language : "en";

    if (name.length < 2 || name.length > 60) {
      return Response.json(
        { error: "INVALID_NAME", message: "Name must be between 2 and 60 characters." },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(email)) {
      return Response.json(
        { error: "INVALID_EMAIL", message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return Response.json(
        { error: "WEAK_PASSWORD", message: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return Response.json(
        { error: "EMAIL_EXISTS", message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const user = await createUser({
      name,
      email,
      passwordHash: hashPassword(password),
      username: null,
      emailVerified: false,
    });

    const { token } = await createEmailVerificationToken(user.id, user.email);
    const verifyUrl = `${resolveOrigin(request)}/verify-email?token=${encodeURIComponent(token)}`;
    const delivery = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
      language,
    });

    return Response.json(
      {
        requiresVerification: true,
        email: user.email,
        emailDeliveryMode: delivery.mode,
        devVerifyUrl: delivery.mode === "dev-link" ? verifyUrl : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
