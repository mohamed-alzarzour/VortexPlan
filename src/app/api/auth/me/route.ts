import { connection } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getCurrentSession } from "@/lib/authSession";
import { toPublicAuthUser } from "@/lib/dataStore";

export async function GET() {
  await connection();
  try {
    const session = await getCurrentSession();
    return Response.json({
      user: session ? toPublicAuthUser(session.user) : null,
      databaseMode: isDatabaseConfigured() ? "neon" : "local",
    });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return Response.json({ user: null, databaseMode: "local" });
  }
}
