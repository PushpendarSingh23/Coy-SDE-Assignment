"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Compass,
  GraduationCap,
  Heart,
  MapPin,
} from "lucide-react";
import type { MatchItem, MatchesResponse } from "@/types/discovery";
import { ProfileImage } from "./ProfileImage";

function formatMatchDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Matched recently";
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function MatchesView() {
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchMatches = useCallback(async () => {
    const res = await fetch("/api/matches", { cache: "no-store" });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(errBody?.error ?? "Unable to load matches.");
    }

    const data = (await res.json()) as MatchesResponse;
    return data.matches;
  }, []);

  const loadMatches = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const nextMatches = await fetchMatches();
      setMatches(nextMatches);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while fetching matches."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchMatches]);

  useEffect(() => {
    let active = true;
    fetchMatches()
      .then((nextMatches) => {
        if (!active) return;
        setMatches(nextMatches);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while fetching matches."
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchMatches]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[#15121D]">
            Matches
          </h1>
          <p className="mt-1 text-sm font-medium text-[#6D6979]">
            Mutual connections only — people you liked who liked you back.
          </p>
        </div>

        {!isLoading && !errorMessage ? (
          <span
            data-testid="matches-count"
            className="rounded-full border-2 border-[#15121D] bg-[#FFE4EF] px-3.5 py-1 text-xs font-extrabold text-[#15121D] shadow-[2px_2px_0_#15121D]"
          >
            {matches.length} {matches.length === 1 ? "match" : "matches"}
          </span>
        ) : null}
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div
          data-testid="matches-skeleton"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="coy-card animate-pulse overflow-hidden rounded-[24px] bg-white"
            >
              <div className="h-52 w-full border-b-2 border-[#15121D] bg-[#ECE9F2]" />
              <div className="space-y-3 p-4">
                <div className="h-6 w-32 rounded-lg bg-[#ECE9F2]" />
                <div className="h-4 w-40 rounded-lg bg-[#F6F4FA]" />
                <div className="h-4 w-full rounded-lg bg-[#F6F4FA]" />
              </div>
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          data-testid="matches-error"
          className="coy-card flex flex-col items-center rounded-[24px] bg-[#FFE4E8] px-6 py-10 text-center"
        >
          <AlertCircle className="mb-3 h-8 w-8 text-[#D92D3A]" />
          <h2 className="text-lg font-extrabold text-[#15121D]">
            Couldn&apos;t load matches
          </h2>
          <p className="mt-1 max-w-sm text-sm text-[#6D6979]">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadMatches()}
            className="coy-pill-btn mt-5 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-[#15121D]"
          >
            Try again
          </button>
        </div>
      ) : matches.length === 0 ? (
        <div
          data-testid="matches-empty"
          className="coy-card flex flex-col items-center rounded-[26px] bg-[#F6F4FA] px-6 py-14 text-center"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#15121D] bg-[#FFE4EF] shadow-[3px_3px_0_#15121D]">
            <Heart className="h-7 w-7 text-[#FF3D81]" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-[#15121D]">
            No mutual matches yet
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#6D6979]">
            Keep exploring profiles in Discover. Whenever someone you like also
            likes you back, they&apos;ll appear right here.
          </p>
          <Link
            href="/"
            className="coy-pill-btn mt-6 inline-flex items-center gap-2 rounded-full bg-[#FF3D81] px-6 py-3 text-sm font-extrabold text-white"
          >
            <Compass className="h-4 w-4" />
            Go to Discover
          </Link>
        </div>
      ) : (
        <div
          data-testid="matches-grid"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {matches.map((item) => (
            <article
              key={item.id}
              data-testid={`match-card-${item.profile.id}`}
              className="coy-card flex flex-col overflow-hidden rounded-[24px] bg-white"
            >
              <div className="relative h-56 w-full overflow-hidden border-b-2 border-[#15121D] bg-[#F6F4FA]">
                <ProfileImage
                  src={item.profile.photoUrl}
                  alt={`${item.profile.name}, ${item.profile.age}`}
                  className="h-full w-full object-cover object-[50%_35%]"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-[#15121D] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#15121D]">
                  <Calendar className="h-3 w-3 text-[#FF3D81]" />
                  {formatMatchDate(item.matchedAt)}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h2 className="text-xl font-extrabold tracking-[-0.02em] text-[#15121D]">
                    {item.profile.name},{" "}
                    <span className="font-bold text-[#6D6979]">
                      {item.profile.age}
                    </span>
                  </h2>

                  <div className="mt-1.5 space-y-1 text-xs font-semibold text-[#6D6979]">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF3D81]" />
                      <span>{item.profile.city}</span>
                    </p>
                    {item.profile.college ? (
                      <p className="flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#15121D]" />
                        <span className="truncate">{item.profile.college}</span>
                      </p>
                    ) : null}
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#15121D]/90">
                    {item.profile.bio}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.profile.interests.slice(0, 3).map((interest) => (
                    <span
                      key={interest}
                      className="rounded-full border border-[#DDD8E8] bg-[#F6F4FA] px-2.5 py-0.5 text-[11px] font-bold text-[#15121D]"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
