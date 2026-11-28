"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Sparkles, X } from "lucide-react";
import type { MatchedProfileSummary, PublicProfile } from "@/types/discovery";
import { ProfileImage } from "./ProfileImage";

interface MatchModalProps {
  match: {
    id: string;
    profile: MatchedProfileSummary;
  } | null;
  currentUser: PublicProfile | null;
  onClose: () => void;
}

export function MatchModal({ match, currentUser, onClose }: MatchModalProps) {
  useEffect(() => {
    if (!match) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [match, onClose]);

  return (
    <AnimatePresence>
      {match ? (
        <motion.div
          key={match.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-modal-title"
          data-testid="match-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#15121D]/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 12, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="relative w-full max-w-md overflow-hidden rounded-[28px] border-2 border-[#15121D] bg-white p-6 sm:p-8 shadow-[8px_8px_0_#15121D]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close match dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#15121D] bg-[#F6F4FA] text-[#15121D] transition-transform hover:scale-105"
            >
              <X className="h-4 w-4" strokeWidth={2.5} />
            </button>

            <div className="flex flex-col items-center text-center">
              <motion.span
                initial={{ rotate: -8, scale: 0.8 }}
                animate={{ rotate: -3, scale: 1 }}
                transition={{ delay: 0.08, type: "spring", stiffness: 360 }}
                className="mb-4 inline-flex items-center gap-1.5 rounded-full border-2 border-[#15121D] bg-[#FFE45C] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#15121D] shadow-[2px_2px_0_#15121D]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FF3D81]" />
                Mutual interest
              </motion.span>

              <h2
                id="match-modal-title"
                className="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] text-[#15121D]"
              >
                It&apos;s a match!
              </h2>

              <p className="mt-2 max-w-xs text-sm sm:text-base font-medium text-[#6D6979]">
                You and{" "}
                <span className="font-bold text-[#15121D]">
                  {match.profile.name}
                </span>{" "}
                both liked each other.
              </p>

              {/* Overlapping Dual Avatars */}
              <div className="relative my-7 flex items-center justify-center">
                <motion.div
                  initial={{ x: -24, rotate: -10, opacity: 0 }}
                  animate={{ x: 0, rotate: -6, opacity: 1 }}
                  transition={{ delay: 0.12, type: "spring", stiffness: 260 }}
                  className="relative z-10 h-28 w-24 overflow-hidden rounded-2xl border-2 border-[#15121D] bg-[#FFE4EF] shadow-[4px_4px_0_#15121D]"
                >
                  <ProfileImage
                    src={currentUser?.photoUrl ?? "/avatars/demo-user.svg"}
                    alt={currentUser?.name ?? "You"}
                    className="h-full w-full object-cover"
                  />
                </motion.div>

                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.22, type: "spring", stiffness: 400 }}
                  className="relative z-20 -mx-3 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#15121D] bg-[#FF3D81] text-white shadow-[2px_2px_0_#15121D]"
                >
                  <Heart className="h-5 w-5 fill-white" />
                </motion.div>

                <motion.div
                  initial={{ x: 24, rotate: 10, opacity: 0 }}
                  animate={{ x: 0, rotate: 6, opacity: 1 }}
                  transition={{ delay: 0.12, type: "spring", stiffness: 260 }}
                  className="relative z-10 h-28 w-24 overflow-hidden rounded-2xl border-2 border-[#15121D] bg-[#E7E0FF] shadow-[4px_4px_0_#15121D]"
                >
                  <ProfileImage
                    src={match.profile.photoUrl}
                    alt={match.profile.name}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              </div>

              <div className="mb-6 rounded-2xl border border-[#ECE9F2] bg-[#F6F4FA] px-4 py-3 text-xs font-medium text-[#6D6979]">
                {match.profile.name}, {match.profile.age} · {match.profile.city}
                {match.profile.college ? ` · ${match.profile.college}` : ""}
              </div>

              <div className="flex w-full flex-col gap-3">
                <Link
                  href="/matches"
                  className="coy-pill-btn flex w-full items-center justify-center gap-2 rounded-full bg-[#FF3D81] px-6 py-3.5 text-sm font-extrabold text-white"
                >
                  <Heart className="h-4 w-4 fill-white" />
                  View Matches
                </Link>

                <button
                  type="button"
                  onClick={onClose}
                  className="coy-pill-btn flex w-full items-center justify-center rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-[#15121D]"
                >
                  Continue Discovering
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
