import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { jsonNoStore, jsonSafeError } from "@/lib/privacy";

export async function GET() {
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return jsonNoStore({ status: "ok" }, 200);
  } catch {
    return jsonSafeError("Database unavailable.", 503);
  }
}
