import { connection } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getCurrentSession } from "@/lib/authSession";
import { getUserWorkspace, toPublicAuthUser } from "@/lib/dataStore";

export async function GET() {
  await connection();
  try {
    const session = await getCurrentSession();
    if (!session) {
      return Response.json({
        authenticated: false,
        user: null,
        storage: "local",
        connected: false,
        plans: [],
        notes: [],
        links: [],
        settings: null,
        aiMemory: null,
      });
    }

    const workspace = await getUserWorkspace(session.user.id);
    return Response.json({
      authenticated: true,
      user: toPublicAuthUser(session.user),
      storage: isDatabaseConfigured() ? "neon" : "local",
      connected: true,
      ...workspace,
    });
  } catch (error) {
    console.error("GET /api/bootstrap error:", error);
    return Response.json({
      authenticated: false,
      user: null,
      storage: "local",
      connected: false,
      plans: [],
      notes: [],
      links: [],
      settings: null,
      aiMemory: null,
    });
  }
}
