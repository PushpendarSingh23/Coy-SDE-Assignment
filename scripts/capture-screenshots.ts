import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

async function waitForHealth(url: string, timeoutMs = 30_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server did not become healthy at ${url}`);
}

async function main() {
  const outDir = path.join(process.cwd(), "docs", "screenshots");
  fs.mkdirSync(outDir, { recursive: true });

  const serverProc = spawn("npx", ["tsx", "scripts/start-e2e-server.ts"], {
    stdio: "pipe",
    env: {
      ...process.env,
      PORT: "3105",
      PGLITE_DATA_DIR: ".pglite-screenshots",
    },
    shell: process.platform === "win32",
  });

  try {
    await waitForHealth("http://127.0.0.1:3105/api/health");

    const browser = await chromium.launch();
    try {
      // Desktop views
      const desktopContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await desktopContext.newPage();

      await page.goto("http://127.0.0.1:3105/");
      await page.getByTestId("active-profile-card").waitFor({ state: "visible" });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: path.join(outDir, "discover-desktop.png"),
      });

      // Swipe pass on profile-01 -> profile-02 appears
      await page.getByTestId("pass-button").click();
      await page
        .locator('[data-profile-id="profile-02"]')
        .waitFor({ state: "visible" });
      // Like profile-02 -> trigger match celebration modal
      await page.getByTestId("like-button").click();
      await page.getByTestId("match-modal").waitFor({ state: "visible" });
      await page.waitForTimeout(450);
      await page.screenshot({
        path: path.join(outDir, "match-celebration.png"),
      });

      // Navigate to Matches tab
      await page.getByRole("link", { name: "View Matches" }).click();
      await page.getByTestId("match-card-profile-02").waitFor({ state: "visible" });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: path.join(outDir, "matches-desktop.png"),
      });

      // Navigate to Home tab (blank)
      await page.goto("http://127.0.0.1:3105/home");
      await page.getByTestId("home-blank-content").waitFor({ state: "visible" });
      await page.waitForTimeout(200);
      await page.screenshot({
        path: path.join(outDir, "home-blank-desktop.png"),
      });

      await desktopContext.close();

      // Mobile view
      const mobileContext = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto("http://127.0.0.1:3105/");
      await mobilePage
        .getByTestId("active-profile-card")
        .waitFor({ state: "visible" });
      await mobilePage.waitForTimeout(300);
      await mobilePage.screenshot({
        path: path.join(outDir, "discover-mobile.png"),
      });
      await mobileContext.close();
    } finally {
      await browser.close();
    }

    console.log(`Captured screenshots in ${outDir}`);
  } finally {
    serverProc.kill();
    fs.rmSync(path.join(process.cwd(), ".pglite-screenshots"), {
      recursive: true,
      force: true,
    });
  }
}

main().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
