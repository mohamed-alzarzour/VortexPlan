import { getCurrentSession } from "@/lib/authSession";
import { upsertUserLink } from "@/lib/dataStore";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ saved: false, mode: "guest" });
  }
  try {
    const body = await request.json();
    const link = await upsertUserLink(session.user.id, body);
    return Response.json({ saved: true, link }, { status: 201 });
  } catch (error) {
    console.error("POST /api/links error:", error);
    return Response.json({ error: "Failed to save link" }, { status: 500 });
  }
}
