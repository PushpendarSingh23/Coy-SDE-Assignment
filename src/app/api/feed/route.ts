import { NextRequest } from "next/server";
import { getCurrentUserId } from "@/lib/auth";
import { jsonNoStore, jsonSafeError } from "@/lib/privacy";
import { feedQuerySchema } from "@/lib/validation";
import { getDiscoverFeed } from "@/services/discovery.service";

export async function GET(request: NextRequest) {
  try {
    const rawLimit = request.nextUrl.searchParams.get("limit");
    const parsedQuery = feedQuerySchema.safeParse({
      limit: rawLimit ?? undefined,
    });

    if (!parsedQuery.success) {
      return jsonSafeError(
        parsedQuery.error.issues[0]?.message ?? "Invalid query parameters.",
        400
      );
    }

    const userId = getCurrentUserId();
    const feed = await getDiscoverFeed(userId, parsedQuery.data.limit);
    return jsonNoStore(feed, 200);
  } catch (error) {
    console.error("GET /api/feed failed:", error instanceof Error ? error.message : "Unknown error");
    return jsonSafeError("Unable to load discovery feed right now.", 500);
  }
}
