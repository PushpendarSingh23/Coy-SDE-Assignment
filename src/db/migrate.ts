import { config } from "dotenv";
import fs from "node:fs";

config({ path: ".env.local" });
config();
import path from "node:path";
import { sql } from "drizzle-orm";
import { getDb } from "./index";

export async function runMigrations(): Promise<void> {
  const db = getDb();
  const drizzleDir = path.join(process.cwd(), "drizzle");
  const files = fs
    .readdirSync(drizzleDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const fullPath = path.join(drizzleDir, file);
    const content = fs.readFileSync(fullPath, "utf8");
    const statements = content
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const statement of statements) {
      try {
        await db.execute(sql.raw(statement));
      } catch (error) {
        const message =
          error instanceof Error ? error.message.toLowerCase() : "";
        if (
          message.includes("already exists") ||
          message.includes("duplicate")
        ) {
          continue;
        }
        throw error;
      }
    }
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log("Database migrations applied successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
