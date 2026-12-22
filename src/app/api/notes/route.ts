import { getCurrentSession } from "@/lib/authSession";
import { upsertUserNote } from "@/lib/dataStore";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ saved: false, mode: "guest" });
  }
  try {
    const body = await request.json();
    const note = await upsertUserNote(session.user.id, body);
    return Response.json({ saved: true, note }, { status: 201 });
  } catch (error) {
    console.error("POST /api/notes error:", error);
    return Response.json({ error: "Failed to save note" }, { status: 500 });
  }
}
