import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as getFeedRoute } from "@/app/api/feed/route";
import { GET as getMatchesRoute } from "@/app/api/matches/route";
import { POST as postSwipeRoute } from "@/app/api/swipe/route";
import { setTestDatabase, type AppDatabase } from "@/db";
import { runMigrations } from "@/db/migrate";
import * as schema from "@/db/schema";
import { matches, swipes, users } from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import {
  DiscoveryServiceError,
  getDiscoverFeed,
  getMutualMatches,
  recordSwipe,
} from "@/services/discovery.service";

const TEST_USER_ID = "demo-user";
const INCOMING_LIKERS = [
  "profile-02",
  "profile-04",
  "profile-07",
  "profile-09",
  "profile-12",
  "profile-16",
  "profile-21",
  "profile-26",
  "profile-32",
  "profile-38",
];

let client: PGlite;
let testDb: AppDatabase;

async function resetDynamicTables() {
  await testDb.delete(matches);
  await testDb.delete(swipes);
  await seedDatabase(testDb, { incomingLikerIds: INCOMING_LIKERS });
}

beforeAll(async () => {
  process.env.DISABLE_RATE_LIMIT = "true";
  process.env.DEMO_USER_ID = TEST_USER_ID;

  client = new PGlite();
  testDb = drizzle(client, { schema }) as unknown as AppDatabase;
  setTestDatabase(testDb);
  await runMigrations();
  await seedDatabase(testDb, { incomingLikerIds: INCOMING_LIKERS });
});

beforeEach(async () => {
  await resetDynamicTables();
});

afterAll(async () => {
  setTestDatabase(undefined);
  await client.close();
});

describe("Coy Discover Backend & Privacy Guarantees", () => {
  it("1 & 2. Feed returns only unswiped profiles and excludes the logged-in user", async () => {
    const feed = await getDiscoverFeed(TEST_USER_ID, 50, testDb);

    expect(feed.profiles.length).toBeGreaterThanOrEqual(40);
    expect(feed.remainingCount).toBe(feed.profiles.length);
    expect(feed.profiles.some((p) => p.id === TEST_USER_ID)).toBe(false);

    // Swipe on first two profiles
    await recordSwipe(TEST_USER_ID, feed.profiles[0].id, "like", testDb);
    await recordSwipe(TEST_USER_ID, feed.profiles[1].id, "pass", testDb);

    const updatedFeed = await getDiscoverFeed(TEST_USER_ID, 50, testDb);
    const ids = new Set(updatedFeed.profiles.map((p) => p.id));
    expect(ids.has(feed.profiles[0].id)).toBe(false);
    expect(ids.has(feed.profiles[1].id)).toBe(false);
    expect(updatedFeed.remainingCount).toBe(feed.profiles.length - 2);
  });

  it("3. Like without reciprocal interest does not create a match", async () => {
    // profile-01 has NOT liked demo-user
    const result = await recordSwipe(TEST_USER_ID, "profile-01", "like", testDb);
    expect(result).toEqual({ success: true, matched: false });

    const matchList = await getMutualMatches(TEST_USER_ID, testDb);
    expect(matchList.matches).toHaveLength(0);
  });

  it("4. Mutual likes create exactly one match", async () => {
    // profile-02 IS in INCOMING_LIKERS
    const result = await recordSwipe(TEST_USER_ID, "profile-02", "like", testDb);
    expect(result.success).toBe(true);
    expect(result.matched).toBe(true);
    if (result.matched) {
      expect(result.match.profile.id).toBe("profile-02");
    }

    const dbMatches = await testDb.select().from(matches);
    expect(dbMatches).toHaveLength(1);
    expect(dbMatches[0].userOneId < dbMatches[0].userTwoId).toBe(true);
  });

  it("5 & 14. Passing never creates a match and passing an incoming liker reveals nothing", async () => {
    // profile-02 HAS liked demo-user, yet passing must reveal nothing and never match
    const passRes = await recordSwipe(TEST_USER_ID, "profile-02", "pass", testDb);
    expect(passRes).toEqual({ success: true, matched: false });
    expect(Object.keys(passRes).sort()).toEqual(["matched", "success"]);

    // Non-liker pass response must be bit-for-bit identical in structure
    const nonLikerPassRes = await recordSwipe(
      TEST_USER_ID,
      "profile-01",
      "pass",
      testDb
    );
    expect(nonLikerPassRes).toEqual(passRes);

    const matchList = await getMutualMatches(TEST_USER_ID, testDb);
    expect(matchList.matches).toHaveLength(0);
  });

  it("6. Previously swiped profiles never reappear across repeated feed queries", async () => {
    await recordSwipe(TEST_USER_ID, "profile-01", "pass", testDb);
    await recordSwipe(TEST_USER_ID, "profile-02", "like", testDb);
    await recordSwipe(TEST_USER_ID, "profile-03", "like", testDb);

    for (let i = 0; i < 3; i += 1) {
      const feed = await getDiscoverFeed(TEST_USER_ID, 50, testDb);
      const ids = feed.profiles.map((p) => p.id);
      expect(ids).not.toContain("profile-01");
      expect(ids).not.toContain("profile-02");
      expect(ids).not.toContain("profile-03");
    }
  });

  it("7. Duplicate swipes are rejected cleanly and do not overwrite or duplicate records", async () => {
    await recordSwipe(TEST_USER_ID, "profile-02", "like", testDb);

    await expect(
      recordSwipe(TEST_USER_ID, "profile-02", "pass", testDb)
    ).rejects.toMatchObject({
      code: "DUPLICATE_SWIPE",
      status: 409,
    });

    await expect(
      recordSwipe(TEST_USER_ID, "profile-02", "like", testDb)
    ).rejects.toMatchObject({
      code: "DUPLICATE_SWIPE",
      status: 409,
    });

    const recordedSwipes = await testDb
      .select()
      .from(swipes)
      .where(eq(swipes.swiperId, TEST_USER_ID));
    expect(recordedSwipes).toHaveLength(1);
    expect(recordedSwipes[0].direction).toBe("like");

    const dbMatches = await testDb.select().from(matches);
    expect(dbMatches).toHaveLength(1);
  });

  it("8, 9 & 10. Rejects invalid profile IDs, invalid directions, malformed JSON, and self-swipes via API", async () => {
    // Self-swipe
    const selfReq = new NextRequest("http://localhost/api/swipe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: TEST_USER_ID, direction: "like" }),
    });
    const selfRes = await postSwipeRoute(selfReq);
    expect(selfRes.status).toBe(400);

    // Invalid profile ID
    const missingReq = new NextRequest("http://localhost/api/swipe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: "non-existent-id", direction: "like" }),
    });
    const missingRes = await postSwipeRoute(missingReq);
    expect(missingRes.status).toBe(404);

    // Invalid direction
    const badDirReq = new NextRequest("http://localhost/api/swipe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: "profile-01", direction: "superlike" }),
    });
    const badDirRes = await postSwipeRoute(badDirReq);
    expect(badDirRes.status).toBe(400);

    // Missing fields
    const incompleteReq = new NextRequest("http://localhost/api/swipe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: "profile-01" }),
    });
    const incompleteRes = await postSwipeRoute(incompleteReq);
    expect(incompleteRes.status).toBe(400);

    // Malformed JSON
    const malformedReq = new NextRequest("http://localhost/api/swipe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad-json",
    });
    const malformedRes = await postSwipeRoute(malformedReq);
    expect(malformedRes.status).toBe(400);
  });

  it("11. Matches endpoint returns only mutual matches and excludes one-way likes", async () => {
    // One-way outgoing like (profile-01 has not liked back)
    await recordSwipe(TEST_USER_ID, "profile-01", "like", testDb);
    // Mutual match (profile-04 has liked demo-user)
    await recordSwipe(TEST_USER_ID, "profile-04", "like", testDb);
    // Pass on another incoming liker (profile-02)
    await recordSwipe(TEST_USER_ID, "profile-02", "pass", testDb);

    const res = await getMatchesRoute();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");

    const body = (await res.json()) as {
      matches: Array<{ profile: { id: string } }>;
    };
    expect(body.matches).toHaveLength(1);
    expect(body.matches[0].profile.id).toBe("profile-04");
  });

  it("12 & 13. Feed and non-match responses contain zero incoming-like metadata", async () => {
    const feedRes = await getFeedRoute(
      new NextRequest("http://localhost/api/feed?limit=50")
    );
    expect(feedRes.status).toBe(200);
    expect(feedRes.headers.get("cache-control")).toContain("no-store");

    const feedJson = (await feedRes.json()) as {
      profiles: Array<Record<string, unknown>>;
    };

    const allowedKeys = [
      "age",
      "bio",
      "city",
      "college",
      "id",
      "interests",
      "name",
      "photoUrl",
    ];
    for (const profile of feedJson.profiles) {
      expect(Object.keys(profile).sort()).toEqual(allowedKeys);
    }

    const rawFeedText = JSON.stringify(feedJson).toLowerCase();
    expect(rawFeedText).not.toContain("liked");
    expect(rawFeedText).not.toContain("incoming");
    expect(rawFeedText).not.toContain("admirer");
    expect(rawFeedText).not.toContain("pending");

    const swipeRes = await postSwipeRoute(
      new NextRequest("http://localhost/api/swipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profileId: "profile-01", direction: "like" }),
      })
    );
    const swipeJson = (await swipeRes.json()) as Record<string, unknown>;
    expect(swipeJson).toEqual({ success: true, matched: false });
  });

  it("15. Concurrent duplicate swipes and simultaneous reciprocal likes never create duplicate matches", async () => {
    // Case A: Concurrent duplicate swipes from demo-user -> profile-02
    const results = await Promise.allSettled([
      recordSwipe(TEST_USER_ID, "profile-02", "like", testDb),
      recordSwipe(TEST_USER_ID, "profile-02", "like", testDb),
      recordSwipe(TEST_USER_ID, "profile-02", "like", testDb),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(2);
    for (const r of rejected) {
      expect(r.reason).toBeInstanceOf(DiscoveryServiceError);
      expect((r.reason as DiscoveryServiceError).status).toBe(409);
    }

    // Case B: Simultaneous reciprocal likes between demo-user and profile-01 (no prior like)
    const reciprocalResults = await Promise.all([
      recordSwipe(TEST_USER_ID, "profile-01", "like", testDb),
      recordSwipe("profile-01", TEST_USER_ID, "like", testDb),
    ]);

    const matchCount = reciprocalResults.filter((r) => r.matched).length;
    expect(matchCount).toBe(1);

    const canonicalMatches = await testDb
      .select({ count: sql<number>`count(*)::int` })
      .from(matches);
    expect(canonicalMatches[0]?.count).toBe(2); // profile-02 + profile-01
  });

  it("16. Swipes and matches persist across fresh service invocations and re-seeding", async () => {
    await recordSwipe(TEST_USER_ID, "profile-02", "like", testDb);
    await recordSwipe(TEST_USER_ID, "profile-03", "pass", testDb);

    // Running idempotent seed again must not reset swipe history or matches
    await seedDatabase(testDb, { incomingLikerIds: INCOMING_LIKERS });

    const feedAfter = await getDiscoverFeed(TEST_USER_ID, 50, testDb);
    const feedIds = feedAfter.profiles.map((p) => p.id);
    expect(feedIds).not.toContain("profile-02");
    expect(feedIds).not.toContain("profile-03");

    const matchesAfter = await getMutualMatches(TEST_USER_ID, testDb);
    expect(matchesAfter.matches.map((m) => m.profile.id)).toEqual(["profile-02"]);

    // Verify all seeded profiles satisfy adult age >= 18
    const minors = await testDb
      .select()
      .from(users)
      .where(sql`${users.age} < 18`);
    expect(minors).toHaveLength(0);
  });
});
