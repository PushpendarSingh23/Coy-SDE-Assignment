"use client";

import { useState } from "react";

interface ProfileImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProfileImage({ src, alt, className = "" }: ProfileImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const effectiveSrc = failedSrc === src ? "/avatars/fallback.svg" : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={effectiveSrc}
      alt={alt}
      draggable={false}
      onError={() => {
        if (effectiveSrc !== "/avatars/fallback.svg") {
          setFailedSrc(src);
        }
      }}
      className={className}
    />
  );
}
