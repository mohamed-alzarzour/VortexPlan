import {
  createEmailVerificationToken,
  findUserByEmail,
} from "@/lib/dataStore";
import { sendVerificationEmail } from "@/lib/emailService";
import { getCurrentSession } from "@/lib/authSession";
import type { Language } from "@/types/vortex";

function resolveOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const session = await getCurrentSession();
    const emailInput = String(body.email || session?.user.email || "")
      .trim()
      .toLowerCase();
    const language: Language =
      body.language === "ar" || body.language === "tr" ? body.language : "en";

    if (!emailInput) {
      return Response.json({ error: "MISSING_EMAIL" }, { status: 400 });
    }

    const user = await findUserByEmail(emailInput);
    if (!user || user.emailVerified) {
      // Avoid user enumeration — return generic success
      return Response.json({ sent: true });
    }

    const { token } = await createEmailVerificationToken(user.id, user.email);
    const verifyUrl = `${resolveOrigin(request)}/verify-email?token=${encodeURIComponent(token)}`;
    const delivery = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
      language,
    });

    return Response.json({
      sent: true,
      emailDeliveryMode: delivery.mode,
      devVerifyUrl: delivery.mode === "dev-link" ? verifyUrl : undefined,
    });
  } catch (error) {
    console.error("POST /api/auth/resend-verification error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
