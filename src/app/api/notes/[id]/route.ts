import { getCurrentSession } from "@/lib/authSession";
import { deleteUserNote, updateUserNote } from "@/lib/dataStore";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ saved: false, mode: "guest" });
  }
  try {
    const { id } = await params;
    const body = await request.json();
    const ok = await updateUserNote(session.user.id, id, body);
    if (!ok) {
      return Response.json({ error: "Note not found" }, { status: 404 });
    }
    return Response.json({ saved: true });
  } catch (error) {
    console.error("PATCH /api/notes/[id] error:", error);
    return Response.json({ error: "Failed to update note" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ deleted: false, mode: "guest" });
  }
  try {
    const { id } = await params;
    await deleteUserNote(session.user.id, id);
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/notes/[id] error:", error);
    return Response.json({ error: "Failed to delete note" }, { status: 500 });
  }
}
