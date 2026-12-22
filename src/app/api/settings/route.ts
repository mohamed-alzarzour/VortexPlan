import { getCurrentSession } from "@/lib/authSession";
import { saveUserSettings } from "@/lib/dataStore";
import { DEFAULT_SETTINGS, type VortexSettings } from "@/types/vortex";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ saved: false, mode: "guest" });
  }
  try {
    const body = await request.json();
    const next: VortexSettings = {
      language:
        body.language === "ar" || body.language === "tr" ? body.language : "en",
      theme: body.theme === "light" ? "light" : "dark",
      palette:
        body.palette === "noir" || body.palette === "nordic"
          ? body.palette
          : "swiss",
      vortexMode:
        body.vortexMode === "3d" || body.vortexMode === "blocks"
          ? body.vortexMode
          : "2d",
      vortexDays: Math.min(
        30,
        Math.max(1, Number(body.vortexDays) || DEFAULT_SETTINGS.vortexDays)
      ),
      birthdate: typeof body.birthdate === "string" ? body.birthdate : "",
    };

    await saveUserSettings(session.user.id, next);
    return Response.json({ saved: true, settings: next });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return Response.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
