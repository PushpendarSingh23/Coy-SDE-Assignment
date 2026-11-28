import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium-desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "chromium-mobile",
      use: { ...devices["Pixel 7"], hasTouch: true },
    },
  ],
  webServer: {
    command: "npx tsx scripts/start-e2e-server.ts",
    url: "http://127.0.0.1:3100/api/health",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      USE_PGLITE: "true",
      PGLITE_DATA_DIR: ".pglite-test",
      DISABLE_RATE_LIMIT: "true",
      DEMO_USER_ID: "demo-user",
      PORT: "3100",
    },
  },
});
