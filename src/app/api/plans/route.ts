import { connection } from "next/server";
import { getCurrentSession } from "@/lib/authSession";
import { getUserWorkspace, upsertUserPlan } from "@/lib/dataStore";

export async function GET() {
  await connection();
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ plans: [] });
  }
  const ws = await getUserWorkspace(session.user.id);
  return Response.json({ plans: ws.plans });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ saved: false, mode: "guest" });
  }
  try {
    const body = await request.json();
    const plan = await upsertUserPlan(session.user.id, body);
    return Response.json({ saved: true, plan }, { status: 201 });
  } catch (error) {
    console.error("POST /api/plans error:", error);
    return Response.json({ error: "Failed to save plan" }, { status: 500 });
  }
}
