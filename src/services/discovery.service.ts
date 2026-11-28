import { and, asc, desc, eq, inArray, ne, notExists, or, sql } from "drizzle-orm";
import { getDb, type AppDatabase } from "@/db";
import { matches, swipes, users } from "@/db/schema";
import { toMatchedProfileSummary, toPublicProfile } from "@/lib/privacy";
import type {
  FeedResponse,
  MatchesResponse,
  PublicProfile,
  SwipeDirection,
  SwipeResponse,
} from "@/types/discovery";

export class DiscoveryServiceError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "DiscoveryServiceError";
    this.code = code;
    this.status = status;
  }
}

function canonicalPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function getCurrentUserProfile(
  userId: string,
  database?: AppDatabase
): Promise<PublicProfile | null> {
  const db = database ?? getDb();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      age: users.age,
      photoUrl: users.photoUrl,
      bio: users.bio,
      city: users.city,
      college: users.college,
      interests: users.interests,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return rows[0] ? toPublicProfile(rows[0]) : null;
}

export async function getDiscoverFeed(
  userId: string,
  limit = 20,
  database?: AppDatabase
): Promise<FeedResponse> {
  const db = database ?? getDb();

  const unswipedFilter = and(
    ne(users.id, userId),
    notExists(
      db
        .select({ id: swipes.id })
        .from(swipes)
        .where(and(eq(swipes.swiperId, userId), eq(swipes.targetId, users.id)))
    )
  );

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        age: users.age,
        photoUrl: users.photoUrl,
        bio: users.bio,
        city: users.city,
        college: users.college,
        interests: users.interests,
      })
      .from(users)
      .where(unswipedFilter)
      .orderBy(asc(users.createdAt), asc(users.id))
      .limit(limit),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(unswipedFilter),
  ]);

  return {
    profiles: rows.map(toPublicProfile),
    remainingCount: countRows[0]?.count ?? rows.length,
  };
}

export async function recordSwipe(
  userId: string,
  targetId: string,
  direction: SwipeDirection,
  database?: AppDatabase
): Promise<SwipeResponse> {
  if (userId === targetId) {
    throw new DiscoveryServiceError(
      "SELF_SWIPE",
      "You cannot swipe on your own profile.",
      400
    );
  }

  const db = database ?? getDb();
  const [userOneId, userTwoId] = canonicalPair(userId, targetId);

  return db.transaction(async (tx) => {
    // Acquire row locks on both users in canonical ID order to serialize
    // concurrent duplicate swipes and simultaneous reciprocal likes safely.
    const lockedUsers = await tx
      .select({
        id: users.id,
        name: users.name,
        age: users.age,
        photoUrl: users.photoUrl,
        bio: users.bio,
        city: users.city,
        college: users.college,
        interests: users.interests,
      })
      .from(users)
      .where(inArray(users.id, [userOneId, userTwoId]))
      .orderBy(asc(users.id))
      .for("update");

    const currentUserRow = lockedUsers.find((u) => u.id === userId);
    if (!currentUserRow) {
      throw new DiscoveryServiceError(
        "USER_NOT_FOUND",
        "Active user profile is not initialized.",
        500
      );
    }

    const targetUserRow = lockedUsers.find((u) => u.id === targetId);
    if (!targetUserRow) {
      throw new DiscoveryServiceError(
        "PROFILE_NOT_FOUND",
        "Target profile does not exist.",
        404
      );
    }

    const insertedSwipes = await tx
      .insert(swipes)
      .values({
        swiperId: userId,
        targetId,
        direction,
      })
      .onConflictDoNothing()
      .returning({ id: swipes.id });

    if (insertedSwipes.length === 0) {
      throw new DiscoveryServiceError(
        "DUPLICATE_SWIPE",
        "You have already swiped on this profile.",
        409
      );
    }

    // Passing never checks or reveals incoming likes.
    if (direction === "pass") {
      return {
        success: true,
        matched: false,
      };
    }

    const reciprocalLikes = await tx
      .select({ id: swipes.id })
      .from(swipes)
      .where(
        and(
          eq(swipes.swiperId, targetId),
          eq(swipes.targetId, userId),
          eq(swipes.direction, "like")
        )
      )
      .limit(1);

    if (reciprocalLikes.length === 0) {
      return {
        success: true,
        matched: false,
      };
    }

    const insertedMatches = await tx
      .insert(matches)
      .values({
        userOneId,
        userTwoId,
      })
      .onConflictDoNothing()
      .returning({ id: matches.id });

    let matchId = insertedMatches[0]?.id;
    if (!matchId) {
      const existingMatch = await tx
        .select({ id: matches.id })
        .from(matches)
        .where(
          and(eq(matches.userOneId, userOneId), eq(matches.userTwoId, userTwoId))
        )
        .limit(1);
      matchId = existingMatch[0]?.id;
    }

    if (!matchId) {
      throw new DiscoveryServiceError(
        "MATCH_PERSISTENCE_ERROR",
        "Unable to confirm mutual match.",
        500
      );
    }

    return {
      success: true,
      matched: true,
      match: {
        id: matchId,
        profile: toMatchedProfileSummary(targetUserRow),
      },
    };
  });
}

export async function getMutualMatches(
  userId: string,
  database?: AppDatabase
): Promise<MatchesResponse> {
  const db = database ?? getDb();

  const rows = await db
    .select({
      matchId: matches.id,
      matchedAt: matches.createdAt,
      userOneId: matches.userOneId,
      userTwoId: matches.userTwoId,
      profileId: users.id,
      name: users.name,
      age: users.age,
      photoUrl: users.photoUrl,
      bio: users.bio,
      city: users.city,
      college: users.college,
      interests: users.interests,
    })
    .from(matches)
    .innerJoin(
      users,
      or(
        and(eq(matches.userOneId, userId), eq(users.id, matches.userTwoId)),
        and(eq(matches.userTwoId, userId), eq(users.id, matches.userOneId))
      )
    )
    .orderBy(desc(matches.createdAt), desc(matches.id));

  return {
    matches: rows.map((row) => ({
      id: row.matchId,
      matchedAt: row.matchedAt.toISOString(),
      profile: toPublicProfile({
        id: row.profileId,
        name: row.name,
        age: row.age,
        photoUrl: row.photoUrl,
        bio: row.bio,
        city: row.city,
        college: row.college,
        interests: row.interests,
      }),
    })),
  };
}
