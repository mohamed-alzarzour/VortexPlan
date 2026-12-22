import { getCurrentSession } from "@/lib/authSession";
import { saveUserAiMemory } from "@/lib/dataStore";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ saved: false, mode: "guest" });
  }

  try {
    const body = await request.json();
    await saveUserAiMemory(session.user.id, {
      enabled: Boolean(body.enabled),
      learnedFacts: Array.isArray(body.learnedFacts) ? body.learnedFacts : [],
      recentHistory: Array.isArray(body.recentHistory) ? body.recentHistory : [],
    });
    return Response.json({ saved: true });
  } catch (error) {
    console.error("PATCH /api/ai-memory error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
