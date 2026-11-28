import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    age: integer("age").notNull(),
    photoUrl: text("photo_url").notNull(),
    bio: text("bio").notNull(),
    city: text("city").notNull(),
    college: text("college"),
    interests: text("interests").array().notNull().default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check("users_age_adult_check", sql`${table.age} >= 18`),
    index("users_created_at_id_idx").on(table.createdAt, table.id),
  ]
);

export const swipes = pgTable(
  "swipes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    swiperId: text("swiper_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetId: text("target_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    direction: text("direction").$type<"like" | "pass">().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("swipes_swiper_target_unique").on(
      table.swiperId,
      table.targetId
    ),
    check(
      "swipes_direction_check",
      sql`${table.direction} IN ('like', 'pass')`
    ),
    check("swipes_no_self_swipe", sql`${table.swiperId} <> ${table.targetId}`),
    index("swipes_swiper_created_idx").on(table.swiperId, table.createdAt),
    index("swipes_target_direction_idx").on(table.targetId, table.direction),
  ]
);

export const matches = pgTable(
  "matches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userOneId: text("user_one_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userTwoId: text("user_two_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("matches_users_unique").on(table.userOneId, table.userTwoId),
    check(
      "matches_canonical_order_check",
      sql`${table.userOneId} < ${table.userTwoId}`
    ),
    index("matches_user_one_idx").on(table.userOneId),
    index("matches_user_two_idx").on(table.userTwoId),
    index("matches_created_at_idx").on(table.createdAt),
  ]
);

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type SwipeRow = typeof swipes.$inferSelect;
export type MatchRow = typeof matches.$inferSelect;
