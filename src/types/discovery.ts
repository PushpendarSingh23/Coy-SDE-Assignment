export type SwipeDirection = "like" | "pass";

export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  college: string | null;
  interests: string[];
}

export interface FeedResponse {
  profiles: PublicProfile[];
  remainingCount: number;
}

export interface SwipeRequest {
  profileId: string;
  direction: SwipeDirection;
}

export interface MatchedProfileSummary {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  city: string;
  college: string | null;
}

export type SwipeResponse =
  | {
      success: true;
      matched: false;
    }
  | {
      success: true;
      matched: true;
      match: {
        id: string;
        profile: MatchedProfileSummary;
      };
    };

export interface MatchItem {
  id: string;
  matchedAt: string;
  profile: PublicProfile;
}

export interface MatchesResponse {
  matches: MatchItem[];
}
