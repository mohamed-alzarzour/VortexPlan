import { getCurrentSession } from "@/lib/authSession";
import { encryptSecret } from "@/lib/cryptoAuth";
import { saveUserGeminiKey } from "@/lib/dataStore";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const apiKey = String(body.apiKey || "").trim();
    if (apiKey.length < 15) {
      return Response.json(
        { error: "INVALID_KEY", message: "Please paste a valid Google Gemini API key." },
        { status: 400 }
      );
    }

    const encrypted = encryptSecret(apiKey);
    const last4 = apiKey.slice(-4);
    await saveUserGeminiKey(session.user.id, encrypted, last4);

    return Response.json({
      saved: true,
      hasGeminiKey: true,
      geminiKeyLast4: last4,
    });
  } catch (error) {
    console.error("POST /api/settings/api-key error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    await saveUserGeminiKey(session.user.id, null, null);
    return Response.json({
      saved: true,
      hasGeminiKey: false,
      geminiKeyLast4: null,
    });
  } catch (error) {
    console.error("DELETE /api/settings/api-key error:", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
