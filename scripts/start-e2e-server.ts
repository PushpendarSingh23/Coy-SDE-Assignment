import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { runMigrations } from "../src/db/migrate";
import { seedDatabase } from "../src/db/seed";

async function main() {
  const dataDir = path.resolve(
    process.cwd(),
    process.env.PGLITE_DATA_DIR || ".pglite-test"
  );
  fs.rmSync(dataDir, { recursive: true, force: true });

  process.env.USE_PGLITE = "true";
  process.env.PGLITE_DATA_DIR = dataDir;
  process.env.DISABLE_RATE_LIMIT = "true";

  await runMigrations();
  await seedDatabase();

  const port = process.env.PORT || "3100";
  const nextBin = require.resolve("next/dist/bin/next");
  const child = spawn(
    process.execPath,
    [nextBin, "start", "-p", port, "-H", "127.0.0.1"],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        USE_PGLITE: "true",
        PGLITE_DATA_DIR: dataDir,
        DISABLE_RATE_LIMIT: "true",
      },
    }
  );

  const shutdown = () => {
    child.kill();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("Failed to start E2E server:", err);
  process.exit(1);
});
