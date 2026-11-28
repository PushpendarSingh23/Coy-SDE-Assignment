import { NextResponse } from "next/server";
import type { UserRow } from "@/db/schema";
import type { MatchedProfileSummary, PublicProfile } from "@/types/discovery";

export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

/**
 * Explicit allowlist projection for public profile fields.
 * Guarantees internal flags, timestamps, or non-public attributes are never serialized.
 */
export function toPublicProfile(
  row: Pick<
    UserRow,
    "id" | "name" | "age" | "photoUrl" | "bio" | "city" | "college" | "interests"
  >
): PublicProfile {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    photoUrl: row.photoUrl,
    bio: row.bio,
    city: row.city,
    college: row.college ?? null,
    interests: Array.isArray(row.interests) ? [...row.interests] : [],
  };
}

export function toMatchedProfileSummary(
  row: Pick<UserRow, "id" | "name" | "age" | "photoUrl" | "city" | "college">
): MatchedProfileSummary {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    photoUrl: row.photoUrl,
    city: row.city,
    college: row.college ?? null,
  };
}

export function jsonNoStore<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export function jsonSafeError(
  message: string,
  status: number
): NextResponse<{ success: false; error: string }> {
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}
