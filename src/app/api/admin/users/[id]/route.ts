import { getCurrentSession } from "@/lib/authSession";
import { hashPassword } from "@/lib/cryptoAuth";
import {
  adminDeleteUser,
  adminSetUserBan,
  adminUpdateUserPassword,
  findUserById,
} from "@/lib/dataStore";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") {
    return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const target = await findUserById(id);
    if (!target) {
      return Response.json({ error: "USER_NOT_FOUND" }, { status: 404 });
    }

    // Password reset
    if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
      if (body.newPassword.length < 6) {
        return Response.json(
          { error: "WEAK_PASSWORD", message: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }
      await adminUpdateUserPassword(id, hashPassword(body.newPassword));
    }

    // Ban / Unban (prevent banning yourself)
    if (typeof body.isBanned === "boolean") {
      if (id === session.user.id && body.isBanned) {
        return Response.json(
          { error: "CANNOT_BAN_SELF", message: "You cannot ban your own admin account." },
          { status: 400 }
        );
      }
      const updated = await adminSetUserBan(
        id,
        body.isBanned,
        typeof body.banReason === "string" ? body.banReason : null
      );
      return Response.json({ ok: true, user: updated });
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/admin/users/[id] error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") {
    return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const { id } = await params;
    if (id === session.user.id) {
      return Response.json(
        { error: "CANNOT_DELETE_SELF", message: "You cannot delete your own admin account." },
        { status: 400 }
      );
    }

    const ok = await adminDeleteUser(id);
    if (!ok) {
      return Response.json({ error: "USER_NOT_FOUND" }, { status: 404 });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/users/[id] error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
