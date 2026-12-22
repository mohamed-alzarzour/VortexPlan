import { connection } from "next/server";
import { getCurrentSession } from "@/lib/authSession";
import { listUsersForAdmin } from "@/lib/dataStore";

/**
 * Privacy-Respecting Admin User Directory:
 * Strictly returns basic account metadata (never plans, notes, links, AI memory, or API keys).
 */
export async function GET() {
  await connection();
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") {
    return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const users = await listUsersForAdmin();
    return Response.json({ users });
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
