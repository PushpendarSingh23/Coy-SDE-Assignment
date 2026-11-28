import { expect, test } from "@playwright/test";

test.describe.serial("Coy Discover End-to-End Flows", () => {
  test("Discover is default, Home is blank, Matches empty state works, and swiping/matching persists across reloads", async ({
    page,
    request,
    browserName,
  }, testInfo) => {
    const isMobileProject = testInfo.project.name === "chromium-mobile";

    if (!isMobileProject) {
      // Verify root assignment endpoints (/feed, /swipe, /matches) without HTML Accept header
      const feedApiRes = await request.get("/feed?limit=5", {
        headers: { Accept: "application/json" },
      });
      expect(feedApiRes.status()).toBe(200);
      const feedApiJson = (await feedApiRes.json()) as {
        profiles: Array<{ id: string }>;
      };
      expect(feedApiJson.profiles.length).toBe(5);
      expect(JSON.stringify(feedApiJson).toLowerCase()).not.toContain("incoming");

      // Check blank Home tab
      await page.goto("/home");
      await expect(page.getByTestId("home-blank-content")).toBeVisible();
      await expect(page.getByTestId("home-blank-content")).toBeEmpty();

      // Check Matches empty state before any matches exist
      await page.goto("/matches");
      await expect(page.getByTestId("matches-empty")).toBeVisible();

      // Open default Discover page (/)
      await page.goto("/");
      const card = page.getByTestId("active-profile-card");
      await expect(card).toBeVisible();
      await expect(card).toHaveAttribute("data-profile-id", "profile-01");

      // Verify zero horizontal overflow on desktop
      const overflowDesktop = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflowDesktop).toBe(false);

      // Verify API failure handling restores card cleanly
      let failedOnce = false;
      await page.route("**/api/swipe", async (route) => {
        if (!failedOnce) {
          failedOnce = true;
          await route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ success: false, error: "Temporary failure" }),
          });
          return;
        }
        await route.continue();
      });

      await page.getByTestId("pass-button").click();
      await expect(page.getByTestId("discover-error")).toBeVisible();
      // Card should still be profile-01 after failure
      await expect(page.getByTestId("active-profile-card")).toHaveAttribute(
        "data-profile-id",
        "profile-01"
      );
      await page.unroute("**/api/swipe");

      // Pass profile-01 via Pass button (no match modal)
      await page.getByTestId("pass-button").click();
      await expect(page.getByTestId("active-profile-card")).toHaveAttribute(
        "data-profile-id",
        "profile-02"
      );
      await expect(page.getByTestId("match-modal")).toBeHidden();

      // Like profile-02 (an incoming liker) -> Match celebration appears!
      await page.getByTestId("like-button").click();
      await expect(page.getByTestId("match-modal")).toBeVisible();
      await expect(page.getByTestId("match-modal")).toContainText("It's a match!");
      await expect(page.getByTestId("match-modal")).toContainText("Rhea");

      // Navigate via View Matches button
      await page.getByRole("link", { name: "View Matches" }).click();
      await expect(page).toHaveURL(/\/matches$/);
      await expect(page.getByTestId("match-card-profile-02")).toBeVisible();

      // Reload Matches to confirm persistence
      await page.reload();
      await expect(page.getByTestId("match-card-profile-02")).toBeVisible();

      // Reload Discover to confirm profile-01 and profile-02 never reappear
      await page.goto("/");
      await expect(page.getByTestId("active-profile-card")).toHaveAttribute(
        "data-profile-id",
        "profile-03"
      );
    } else {
      // Mobile project: test touch/drag gestures, mobile bottom nav, zero overflow, and empty state
      await page.goto("/");
      const card = page.getByTestId("active-profile-card");
      await expect(card).toBeVisible();

      // Check mobile zero horizontal overflow
      const overflowMobile = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflowMobile).toBe(false);

      // Drag left on profile-03 to pass
      const box = await card.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        const startX = box.x + box.width / 2;
        const startY = box.y + box.height / 2;
        await page.mouse.move(startX, startY);
        await page.mouse.down();
        await page.mouse.move(startX - 180, startY, { steps: 10 });
        await page.mouse.up();
      }

      await expect(page.getByTestId("active-profile-card")).toHaveAttribute(
        "data-profile-id",
        "profile-04",
        { timeout: 10_000 }
      );

      // Drag right on profile-04 (incoming liker) to match
      const card2 = page.getByTestId("active-profile-card");
      const box2 = await card2.boundingBox();
      if (box2) {
        const startX = box2.x + box2.width / 2;
        const startY = box2.y + box2.height / 2;
        await page.mouse.move(startX, startY);
        await page.mouse.down();
        await page.mouse.move(startX + 180, startY, { steps: 10 });
        await page.mouse.up();
      }

      await expect(page.getByTestId("match-modal")).toBeVisible({ timeout: 10_000 });
      await page.getByRole("button", { name: "Continue Discovering" }).click();
      await expect(page.getByTestId("match-modal")).toBeHidden();

      // Verify Home tab via mobile bottom nav
      await page
        .getByRole("navigation", { name: "Bottom navigation" })
        .getByRole("link", { name: "Home" })
        .click();
      await expect(page).toHaveURL(/\/home$/);
      await expect(page.getByTestId("home-blank-content")).toBeEmpty();

      // Verify Matches tab shows both confirmed matches (profile-02 and profile-04)
      await page
        .getByRole("navigation", { name: "Bottom navigation" })
        .getByRole("link", { name: "Matches" })
        .click();
      await expect(page).toHaveURL(/\/matches$/);
      await expect(page.getByTestId("match-card-profile-02")).toBeVisible();
      await expect(page.getByTestId("match-card-profile-04")).toBeVisible();

      // Swipe remaining profiles via API so Discover reaches real empty state
      while (true) {
        const res = await request.get("/api/feed?limit=50");
        const data = (await res.json()) as {
          profiles: Array<{ id: string }>;
        };
        if (data.profiles.length === 0) break;
        for (const p of data.profiles) {
          await request.post("/swipe", {
            data: { profileId: p.id, direction: "pass" },
          });
        }
      }

      await page.goto("/");
      await expect(page.getByTestId("discover-empty")).toBeVisible();
      void browserName;
    }
  });
});
