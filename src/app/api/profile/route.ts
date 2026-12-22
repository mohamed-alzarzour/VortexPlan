import { connection } from "next/server";
import { getCurrentSession } from "@/lib/authSession";
import {
  createEmailVerificationToken,
  findUserByEmail,
  toPublicAuthUser,
  updateUserProfile,
} from "@/lib/dataStore";
import { sendVerificationEmail } from "@/lib/emailService";
import type { Language } from "@/types/vortex";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_BYTES = 200_000; // ~200 KB max for compressed 256x256 avatar

function resolveOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

export async function GET() {
  await connection();
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  return Response.json({ user: toPublicAuthUser(session.user) });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const patch: {
      name?: string;
      email?: string;
      birthdate?: string | null;
      avatarUrl?: string | null;
      emailVerified?: boolean;
    } = {};

    if ("name" in body) {
      const name = String(body.name || "").trim();
      if (name.length < 2 || name.length > 60) {
        return Response.json(
          { error: "INVALID_NAME", message: "Name must be between 2 and 60 characters." },
          { status: 400 }
        );
      }
      patch.name = name;
    }

    if ("birthdate" in body) {
      const bd = String(body.birthdate || "").trim();
      if (bd && !/^\d{4}-\d{2}-\d{2}$/.test(bd)) {
        return Response.json(
          { error: "INVALID_BIRTHDATE", message: "Invalid birthdate format." },
          { status: 400 }
        );
      }
      patch.birthdate = bd || null;
    }

    if ("avatarUrl" in body) {
      if (body.avatarUrl === null || body.avatarUrl === "") {
        patch.avatarUrl = null;
      } else {
        const av = String(body.avatarUrl);
        if (av.length > MAX_AVATAR_BYTES || !DATA_IMAGE_RE.test(av)) {
          return Response.json(
            {
              error: "INVALID_AVATAR",
              message: "Avatar image must be a compressed PNG/JPEG/WebP under 200 KB.",
            },
            { status: 400 }
          );
        }
        patch.avatarUrl = av;
      }
    }

    let emailChanged = false;
    let newEmail = session.user.email;
    if ("email" in body) {
      const candidateEmail = String(body.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(candidateEmail)) {
        return Response.json(
          { error: "INVALID_EMAIL", message: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      if (candidateEmail !== session.user.email.toLowerCase()) {
        const collision = await findUserByEmail(candidateEmail);
        if (collision && collision.id !== session.user.id) {
          return Response.json(
            { error: "EMAIL_EXISTS", message: "This email is already used by another account." },
            { status: 409 }
          );
        }
        patch.email = candidateEmail;
        patch.emailVerified = false;
        emailChanged = true;
        newEmail = candidateEmail;
      }
    }

    const updated = await updateUserProfile(session.user.id, patch);
    if (!updated) {
      return Response.json({ error: "USER_NOT_FOUND" }, { status: 404 });
    }

    if (emailChanged) {
      const { token } = await createEmailVerificationToken(updated.id, newEmail);
      const verifyUrl = `${resolveOrigin(request)}/verify-email?token=${encodeURIComponent(token)}`;
      const lang: Language =
        body.language === "ar" || body.language === "tr" ? body.language : "en";
      const delivery = await sendVerificationEmail({
        to: newEmail,
        name: updated.name,
        verifyUrl,
        language: lang,
      });

      return Response.json({
        user: toPublicAuthUser(updated),
        emailVerificationRequired: true,
        emailDeliveryMode: delivery.mode,
        devVerifyUrl: delivery.mode === "dev-link" ? verifyUrl : undefined,
      });
    }

    return Response.json({
      user: toPublicAuthUser(updated),
      emailVerificationRequired: false,
    });
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
