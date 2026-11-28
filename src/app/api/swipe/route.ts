import { NextRequest } from "next/server";
import { getCurrentUserId } from "@/lib/auth";
import { jsonNoStore, jsonSafeError } from "@/lib/privacy";
import { checkRateLimit } from "@/lib/rate-limit";
import { swipeRequestSchema } from "@/lib/validation";
import { DiscoveryServiceError, recordSwipe } from "@/services/discovery.service";

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local-client";
    const rate = checkRateLimit(`swipe:${clientIp}`);
    if (!rate.allowed) {
      return jsonSafeError(
        "Too many swipe requests. Please slow down and try again.",
        429
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonSafeError("Malformed JSON request body.", 400);
    }

    const parsed = swipeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonSafeError(
        parsed.error.issues[0]?.message ?? "Invalid swipe payload.",
        400
      );
    }

    const userId = getCurrentUserId();
    const result = await recordSwipe(
      userId,
      parsed.data.profileId,
      parsed.data.direction
    );

    return jsonNoStore(result, 200);
  } catch (error) {
    if (error instanceof DiscoveryServiceError) {
      return jsonSafeError(error.message, error.status);
    }

    console.error("POST /api/swipe failed:", error instanceof Error ? error.message : "Unknown error");
    return jsonSafeError("Unable to process swipe right now.", 500);
  }
}
