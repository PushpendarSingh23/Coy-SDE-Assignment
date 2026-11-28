import { getCurrentUserId } from "@/lib/auth";
import { jsonNoStore, jsonSafeError } from "@/lib/privacy";
import { getMutualMatches } from "@/services/discovery.service";

export async function GET() {
  try {
    const userId = getCurrentUserId();
    const result = await getMutualMatches(userId);
    return jsonNoStore(result, 200);
  } catch (error) {
    console.error("GET /api/matches failed:", error instanceof Error ? error.message : "Unknown error");
    return jsonSafeError("Unable to load matches right now.", 500);
  }
}
