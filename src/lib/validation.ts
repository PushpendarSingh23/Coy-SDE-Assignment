import { z } from "zod";

export const swipeRequestSchema = z.object({
  profileId: z
    .string({ error: "profileId must be a string." })
    .trim()
    .min(1, "profileId is required.")
    .max(64, "profileId is too long."),
  direction: z.enum(["like", "pass"], {
    error: "direction must be either 'like' or 'pass'.",
  }),
});

export const feedQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("limit must be an integer.")
    .min(1, "limit must be at least 1.")
    .max(50, "limit must not exceed 50.")
    .default(20),
});
