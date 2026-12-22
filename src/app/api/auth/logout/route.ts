import { cookies } from "next/headers";
import { deleteSession } from "@/lib/dataStore";
import { clearSessionCookie, SESSION_COOKIE_NAME } from "@/lib/authSession";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      await deleteSession(token);
    }
    await clearSessionCookie();
    return Response.json({ ok: true });
  } catch (error) {
    console.error("POST /api/auth/logout error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
