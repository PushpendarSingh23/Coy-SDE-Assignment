import { config } from "dotenv";
import { eq, sql } from "drizzle-orm";

config({ path: ".env.local" });
config();
import { getDb, type AppDatabase } from "./index";
import { swipes, users } from "./schema";
import { DEMO_USER_SEED, SEED_PROFILES, type SeedProfile } from "./seed-data";

const DEMO_USER_ID = process.env.DEMO_USER_ID?.trim() || "demo-user";

function toDbUser(profile: SeedProfile, offsetMinutes: number) {
  const baseTime = new Date("2026-01-01T10:00:00.000Z");
  baseTime.setMinutes(baseTime.getMinutes() + offsetMinutes);

  return {
    id: profile.id === "demo-user" ? DEMO_USER_ID : profile.id,
    name: profile.name,
    age: profile.age,
    photoUrl: profile.photoUrl,
    bio: profile.bio,
    city: profile.city,
    college: profile.college ?? null,
    interests: profile.interests,
    createdAt: baseTime,
  };
}

function resolveIncomingLikerIds(): string[] {
  const configured = process.env.SEED_INCOMING_LIKER_IDS?.trim();
  if (configured) {
    return configured
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0 && id !== DEMO_USER_ID);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SEED_INCOMING_LIKER_IDS must be provided via private runtime environment variables in production."
    );
  }

  // Non-production local developer fallback so `npm run db:seed` works out of the box after cloning.
  // Production deployments supply their own private SEED_INCOMING_LIKER_IDS outside source control.
  return [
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
}

export async function seedDatabase(
  database?: AppDatabase,
  options?: { incomingLikerIds?: string[] }
): Promise<{ usersSeeded: number; incomingLikesSeeded: number }> {
  const db = database ?? getDb();

  const demoRecord = toDbUser(DEMO_USER_SEED, 0);
  const profileRecords = SEED_PROFILES.map((p, idx) => toDbUser(p, idx + 1));

  // Idempotently insert users without touching existing swipe history or matches.
  for (const record of [demoRecord, ...profileRecords]) {
    await db
      .insert(users)
      .values(record)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          name: record.name,
          age: record.age,
          photoUrl: record.photoUrl,
          bio: record.bio,
          city: record.city,
          college: record.college,
          interests: record.interests,
        },
      });
  }

  const likerIds = options?.incomingLikerIds ?? resolveIncomingLikerIds();
  let incomingLikesSeeded = 0;

  // Check if any incoming likes already exist for the demo user to keep seeding strictly idempotent.
  const existingIncoming = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(swipes)
    .where(eq(swipes.targetId, DEMO_USER_ID));

  if ((existingIncoming[0]?.count ?? 0) === 0) {
    for (const likerId of likerIds) {
      const inserted = await db
        .insert(swipes)
        .values({
          swiperId: likerId,
          targetId: DEMO_USER_ID,
          direction: "like",
        })
        .onConflictDoNothing()
        .returning({ id: swipes.id });

      if (inserted.length > 0) {
        incomingLikesSeeded += 1;
      }
    }
  }

  return {
    usersSeeded: profileRecords.length + 1,
    incomingLikesSeeded,
  };
}

if (require.main === module) {
  seedDatabase()
    .then((result) => {
      console.log(
        `Seed completed idempotently: ${result.usersSeeded} users ready, ${result.incomingLikesSeeded} incoming likes initialized.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
