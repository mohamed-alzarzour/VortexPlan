import { getCurrentSession } from "@/lib/authSession";
import { hashPassword, verifyPassword } from "@/lib/cryptoAuth";
import { updateUserOwnPassword } from "@/lib/dataStore";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || !verifyPassword(currentPassword, session.user.passwordHash)) {
      return Response.json(
        { error: "WRONG_PASSWORD", message: "Current password is incorrect." },
        { status: 401 }
      );
    }

    if (newPassword.length < 6) {
      return Response.json(
        { error: "WEAK_PASSWORD", message: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await updateUserOwnPassword(session.user.id, hashPassword(newPassword));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("POST /api/profile/password error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
