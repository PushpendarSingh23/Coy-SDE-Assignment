"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  AlertCircle,
  GraduationCap,
  Heart,
  MapPin,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import type {
  FeedResponse,
  MatchedProfileSummary,
  PublicProfile,
  SwipeDirection,
  SwipeResponse,
} from "@/types/discovery";
import { MatchModal } from "./MatchModal";
import { ProfileImage } from "./ProfileImage";

const SWIPE_THRESHOLD_PX = 105;
const SWIPE_VELOCITY_THRESHOLD = 420;

interface SwipeCardProps {
  profile: PublicProfile;
  nextProfile?: PublicProfile;
  isSubmitting: boolean;
  onSwipe: (direction: SwipeDirection) => Promise<void>;
  externalExitDirection: SwipeDirection | null;
}

function ActiveSwipeCard({
  profile,
  nextProfile,
  isSubmitting,
  onSwipe,
  externalExitDirection,
}: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [28, 105], [0, 1]);
  const passOpacity = useTransform(x, [-105, -28], [1, 0]);
  const nextCardScale = useTransform(x, [-180, 0, 180], [0.99, 0.95, 0.99]);

  // Animate offscreen when triggered via button or keyboard.
  useEffect(() => {
    if (!externalExitDirection) {
      return;
    }
    const targetX = externalExitDirection === "like" ? 420 : -420;
    const controls = animate(x, targetX, {
      duration: 0.22,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [externalExitDirection, x]);

  // Snap back cleanly when a swipe is cancelled or fails.
  useEffect(() => {
    if (!isSubmitting && !externalExitDirection) {
      const controls = animate(x, 0, {
        type: "spring",
        stiffness: 380,
        damping: 28,
      });
      return () => controls.stop();
    }
  }, [isSubmitting, externalExitDirection, x]);

  const handleDragEnd = async (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (isSubmitting) {
      animate(x, 0, { type: "spring", stiffness: 380, damping: 28 });
      return;
    }

    const offset = info.offset.x;
    const velocity = info.velocity.x;

    const swipedRight =
      offset >= SWIPE_THRESHOLD_PX ||
      (offset > 45 && velocity >= SWIPE_VELOCITY_THRESHOLD);
    const swipedLeft =
      offset <= -SWIPE_THRESHOLD_PX ||
      (offset < -45 && velocity <= -SWIPE_VELOCITY_THRESHOLD);

    if (swipedRight) {
      animate(x, 420, { duration: 0.2, ease: "easeOut" });
      await onSwipe("like");
      return;
    }

    if (swipedLeft) {
      animate(x, -420, { duration: 0.2, ease: "easeOut" });
      await onSwipe("pass");
      return;
    }

    animate(x, 0, { type: "spring", stiffness: 400, damping: 28 });
  };

  return (
    <div className="relative h-[500px] sm:h-[530px] w-full select-none">
      {/* Subtle Next Card Preview Behind Active Card */}
      {nextProfile ? (
        <motion.div
          style={{ scale: nextCardScale }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-y-2.5 overflow-hidden rounded-[26px] border-2 border-[#15121D] bg-[#F6F4FA] opacity-85"
        >
          <div className="h-[58%] w-full overflow-hidden border-b-2 border-[#15121D] bg-[#ECE9F2]">
            <ProfileImage
              src={nextProfile.photoUrl}
              alt=""
              className="h-full w-full object-cover object-[50%_35%] opacity-75"
            />
          </div>
          <div className="p-5">
            <div className="h-6 w-36 rounded-lg bg-[#ECE9F2]" />
            <div className="mt-2 h-4 w-48 rounded-lg bg-[#ECE9F2]" />
          </div>
        </motion.div>
      ) : null}

      {/* Active Draggable Card */}
      <motion.article
        data-testid="active-profile-card"
        data-profile-id={profile.id}
        style={{ x, rotate, touchAction: "pan-y" }}
        drag={isSubmitting ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.85}
        onDragEnd={handleDragEnd}
        whileDrag={{ cursor: "grabbing" }}
        className="coy-card relative z-10 flex h-full w-full cursor-grab flex-col overflow-hidden rounded-[26px] bg-white"
      >
        {/* Visual LIKE / PASS Drag Stamps */}
        <motion.div
          style={{ opacity: likeOpacity }}
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-5 z-20 -rotate-12 rounded-xl border-2 border-[#15121D] bg-[#CBF4E0] px-4 py-1.5 text-lg font-extrabold tracking-wider text-[#0E8F48] shadow-[3px_3px_0_#15121D]"
        >
          LIKE
        </motion.div>

        <motion.div
          style={{ opacity: passOpacity }}
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-5 z-20 rotate-12 rounded-xl border-2 border-[#15121D] bg-[#FFE4E8] px-4 py-1.5 text-lg font-extrabold tracking-wider text-[#D92D3A] shadow-[3px_3px_0_#15121D]"
        >
          PASS
        </motion.div>

        {/* Portrait Section */}
        <div className="relative h-[56%] w-full shrink-0 overflow-hidden border-b-2 border-[#15121D] bg-[#F6F4FA]">
          <ProfileImage
            src={profile.photoUrl}
            alt={`${profile.name}, ${profile.age}`}
            className="h-full w-full object-cover object-[50%_35%]"
          />

          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border-2 border-[#15121D] bg-white/95 px-3 py-1 text-xs font-bold text-[#15121D] shadow-[2px_2px_0_#15121D]">
            <MapPin className="h-3.5 w-3.5 text-[#FF3D81]" />
            <span>{profile.city}</span>
          </div>
        </div>

        {/* Profile Details */}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2
                data-testid="active-profile-name"
                className="text-2xl font-extrabold tracking-[-0.03em] text-[#15121D]"
              >
                {profile.name},{" "}
                <span className="font-bold text-[#6D6979]">{profile.age}</span>
              </h2>
            </div>

            {profile.college ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#6D6979]">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#15121D]" />
                <span className="truncate">{profile.college}</span>
              </p>
            ) : null}

            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#15121D]/90">
              {profile.bio}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {profile.interests.slice(0, 4).map((interest) => (
              <span
                key={interest}
                className="rounded-full border border-[#DDD8E8] bg-[#F6F4FA] px-2.5 py-1 text-[11px] font-bold text-[#15121D]"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      </motion.article>
    </div>
  );
}

export function DiscoverView() {
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [remainingCount, setRemainingCount] = useState<number>(0);
  const [currentUser, setCurrentUser] = useState<PublicProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [exitDirection, setExitDirection] = useState<SwipeDirection | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeMatch, setActiveMatch] = useState<{
    id: string;
    profile: MatchedProfileSummary;
  } | null>(null);

  const submitLockRef = useRef(false);

  const fetchFeedAndMe = useCallback(async () => {
    const [feedRes, meRes] = await Promise.all([
      fetch("/api/feed?limit=20", { cache: "no-store" }),
      fetch("/api/me", { cache: "no-store" }),
    ]);

    if (!feedRes.ok) {
      const body = (await feedRes.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(body?.error ?? "Unable to load discovery feed.");
    }

    const feedData = (await feedRes.json()) as FeedResponse;
    const meData = meRes.ok
      ? ((await meRes.json()) as { profile: PublicProfile })
      : null;

    return { feedData, meData };
  }, []);

  const loadFeed = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const { feedData, meData } = await fetchFeedAndMe();
        setProfiles(feedData.profiles);
        setRemainingCount(feedData.remainingCount);
        if (meData) {
          setCurrentUser(meData.profile);
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while loading profiles."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [fetchFeedAndMe]
  );

  const topUpFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/feed?limit=20", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as FeedResponse;
      setProfiles((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const additions = data.profiles.filter((p) => !seen.has(p.id));
        return [...prev, ...additions];
      });
      setRemainingCount(data.remainingCount);
    } catch {
      // Non-blocking background top-up; foreground errors are surfaced on direct actions.
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchFeedAndMe()
      .then(({ feedData, meData }) => {
        if (!active) return;
        setProfiles(feedData.profiles);
        setRemainingCount(feedData.remainingCount);
        if (meData) {
          setCurrentUser(meData.profile);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while loading profiles."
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
  }, [fetchFeedAndMe]);

  const activeProfile = profiles[0] ?? null;
  const nextProfile = profiles[1];

  const performSwipe = useCallback(
    async (direction: SwipeDirection, triggeredByButtonOrKey = false) => {
      if (!activeProfile || submitLockRef.current) {
        return;
      }

      submitLockRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);

      if (triggeredByButtonOrKey) {
        setExitDirection(direction);
      }

      try {
        const res = await fetch("/api/swipe", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            profileId: activeProfile.id,
            direction,
          }),
        });

        if (res.status === 409) {
          // Profile was already swiped elsewhere; reconcile queue with server.
          setProfiles((prev) => prev.filter((p) => p.id !== activeProfile.id));
          await topUpFeed();
          return;
        }

        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            errBody?.error ?? "Unable to save your swipe. Please try again."
          );
        }

        const result = (await res.json()) as SwipeResponse;

        if (triggeredByButtonOrKey) {
          await new Promise((resolve) => setTimeout(resolve, 180));
        }

        const remainingAfter = Math.max(0, remainingCount - 1);
        const nextQueueLength = profiles.length - 1;

        setProfiles((prev) => prev.filter((p) => p.id !== activeProfile.id));
        setRemainingCount(remainingAfter);

        if (result.matched) {
          setActiveMatch(result.match);
        }

        if (remainingAfter > nextQueueLength && nextQueueLength <= 4) {
          void topUpFeed();
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Network error. Your card was restored."
        );
      } finally {
        setExitDirection(null);
        setIsSubmitting(false);
        submitLockRef.current = false;
      }
    },
    [activeProfile, profiles.length, remainingCount, topUpFeed]
  );

  // Accessible keyboard controls (ArrowLeft = Pass, ArrowRight = Like).
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (activeMatch || isLoading || !activeProfile || submitLockRef.current) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void performSwipe("pass", true);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        void performSwipe("like", true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeMatch, activeProfile, isLoading, performSwipe]);

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-5 sm:py-8">
      {/* Subtle Top Bar Metadata */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#15121D]">
            Discover
          </h1>
          <p className="text-xs font-medium text-[#6D6979]">
            Swipe right to like, left to pass
          </p>
        </div>

        {!isLoading && activeProfile ? (
          <span
            data-testid="remaining-count"
            className="rounded-full border border-[#DDD8E8] bg-[#F6F4FA] px-3 py-1 text-xs font-bold text-[#15121D]"
          >
            {remainingCount} left
          </span>
        ) : null}
      </div>

      {/* Error Banner */}
      {errorMessage ? (
        <div
          role="alert"
          data-testid="discover-error"
          className="mb-4 flex items-start justify-between gap-3 rounded-2xl border-2 border-[#15121D] bg-[#FFE4E8] p-3.5 text-xs font-semibold text-[#15121D] shadow-[3px_3px_0_#15121D]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D92D3A]" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadFeed(profiles.length === 0)}
            className="shrink-0 rounded-full border border-[#15121D] bg-white px-2.5 py-1 text-[11px] font-bold hover:bg-[#F6F4FA]"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div
          data-testid="discover-skeleton"
          aria-busy="true"
          aria-label="Loading profiles"
          className="coy-card h-[500px] sm:h-[530px] w-full animate-pulse overflow-hidden rounded-[26px] bg-white"
        >
          <div className="h-[56%] w-full border-b-2 border-[#15121D] bg-[#ECE9F2]" />
          <div className="space-y-3 p-5">
            <div className="h-7 w-40 rounded-lg bg-[#ECE9F2]" />
            <div className="h-4 w-52 rounded-lg bg-[#F6F4FA]" />
            <div className="h-4 w-full rounded-lg bg-[#F6F4FA]" />
            <div className="h-4 w-5/6 rounded-lg bg-[#F6F4FA]" />
            <div className="flex gap-2 pt-3">
              <div className="h-6 w-16 rounded-full bg-[#ECE9F2]" />
              <div className="h-6 w-20 rounded-full bg-[#ECE9F2]" />
              <div className="h-6 w-16 rounded-full bg-[#ECE9F2]" />
            </div>
          </div>
        </div>
      ) : activeProfile ? (
        <>
          <ActiveSwipeCard
            key={activeProfile.id}
            profile={activeProfile}
            nextProfile={nextProfile}
            isSubmitting={isSubmitting}
            onSwipe={(dir) => performSwipe(dir, false)}
            externalExitDirection={exitDirection}
          />

          {/* Action Buttons */}
          <div className="mt-6 flex items-center justify-center gap-6">
            <button
              type="button"
              data-testid="pass-button"
              aria-label="Pass"
              disabled={isSubmitting}
              onClick={() => void performSwipe("pass", true)}
              className="coy-pill-btn flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#D92D3A]"
            >
              <X className="h-7 w-7" strokeWidth={2.8} />
            </button>

            <button
              type="button"
              data-testid="like-button"
              aria-label="Like"
              disabled={isSubmitting}
              onClick={() => void performSwipe("like", true)}
              className="coy-pill-btn flex h-16 w-16 items-center justify-center rounded-full bg-[#FF3D81] text-white"
            >
              <Heart className="h-7 w-7 fill-white" strokeWidth={2.4} />
            </button>
          </div>

          <p className="mt-4 hidden text-center text-xs font-medium text-[#6D6979] sm:block">
            Tip: Drag the card, click a button, or use{" "}
            <kbd className="rounded border border-[#DDD8E8] bg-[#F6F4FA] px-1.5 py-0.5 font-sans text-[11px] font-bold text-[#15121D]">
              ←
            </kbd>{" "}
            /{" "}
            <kbd className="rounded border border-[#DDD8E8] bg-[#F6F4FA] px-1.5 py-0.5 font-sans text-[11px] font-bold text-[#15121D]">
              →
            </kbd>{" "}
            keys
          </p>
        </>
      ) : (
        /* Empty State */
        <div
          data-testid="discover-empty"
          className="coy-card flex flex-col items-center rounded-[26px] bg-[#F6F4FA] px-6 py-12 text-center"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#15121D] bg-[#FFE45C] shadow-[3px_3px_0_#15121D]">
            <Sparkles className="h-7 w-7 text-[#15121D]" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-[#15121D]">
            You&apos;re all caught up
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6D6979]">
            You&apos;ve reviewed every profile in your discovery stack right now.
            Check your mutual matches or refresh later for new people.
          </p>

          <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/matches"
              className="coy-pill-btn inline-flex items-center justify-center gap-2 rounded-full bg-[#FF3D81] px-5 py-3 text-sm font-extrabold text-white"
            >
              <Heart className="h-4 w-4 fill-white" />
              View Matches
            </Link>
            <button
              type="button"
              onClick={() => void loadFeed(true)}
              className="coy-pill-btn inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#15121D]"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>
      )}

      <MatchModal
        match={activeMatch}
        currentUser={currentUser}
        onClose={() => setActiveMatch(null)}
      />
    </div>
  );
}
