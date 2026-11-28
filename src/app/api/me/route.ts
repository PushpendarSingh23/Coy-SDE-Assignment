import { getCurrentUserId } from "@/lib/auth";
import { jsonNoStore, jsonSafeError } from "@/lib/privacy";
import { getCurrentUserProfile } from "@/services/discovery.service";

export async function GET() {
  try {
    const userId = getCurrentUserId();
    const profile = await getCurrentUserProfile(userId);
    if (!profile) {
      return jsonSafeError("Demo user profile not initialized.", 404);
    }
    return jsonNoStore({ profile }, 200);
  } catch (error) {
    console.error("GET /api/me failed:", error instanceof Error ? error.message : "Unknown error");
    return jsonSafeError("Unable to load profile.", 500);
  }
}
