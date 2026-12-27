"use client";

import { useState } from "react";

interface PhotoCardProps {
  src?: string;
  caption?: string;
}

export function PhotoCard({
  src = "/me.jpg",
  caption = "drop a photo at public/me.jpg",
}: PhotoCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative mx-auto w-[230px] sm:mx-0 sm:w-[244px]">
      {/* Translucent masking tape accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-3 left-1/2 z-10 h-6 w-20 -translate-x-1/2 -rotate-2 rounded-[2px] bg-[#e8dfc8]/80 shadow-xs backdrop-blur-[1px] dark:bg-[#3a352c]/80"
      />

      <figure className="polaroid-shadow -rotate-2 rounded-sm border border-[var(--rule)] bg-[var(--paper-card)] p-3 pb-4 transition-transform duration-500 ease-out hover:rotate-0">
        <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[2px] bg-[var(--paper-soft)]">
          {!imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt="Daniel Cho"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-5 text-[var(--ink-muted)]">
              {/* Hand-drawn minimal desk & coffee sketch */}
              <svg
                viewBox="0 0 140 120"
                fill="none"
                className="h-28 w-28 text-[var(--ink-muted)]"
                aria-hidden="true"
              >
                {/* Desk line */}
                <path
                  d="M12 96 C48 94, 96 95, 128 96"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {/* Laptop */}
                <path
                  d="M28 94 L34 62 C34.5 59, 36.5 57.5, 39.5 57.5 L78 57.5 C81 57.5, 83 59, 83.5 62 L88 94"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M20 94 L94 94"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Tiny code lines on screen */}
                <path
                  d="M44 68 L58 68 M44 74 L68 74 M44 80 L54 80"
                  stroke="var(--accent)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.85"
                />
                {/* Coffee mug */}
                <path
                  d="M100 76 L100 91 C100 93, 102 94, 104 94 L114 94 C116 94, 118 93, 118 91 L118 76 Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M118 80 C123 80, 124 88, 118 88"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {/* Steam */}
                <path
                  d="M106 70 C104 65, 109 63, 107 58"
                  stroke="var(--accent)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <path
                  d="M113 70 C111 66, 115 63, 113 59"
                  stroke="var(--accent)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              </svg>
              <span className="font-mono-note mt-1 text-[10px] text-[var(--ink-faint)]">
                public/me.jpg
              </span>
            </div>
          )}
        </div>

        <figcaption className="font-hand mt-3 text-center text-lg leading-none text-[var(--ink-muted)]">
          {imgFailed ? caption : "Daniel · Toronto"}
        </figcaption>
      </figure>
    </div>
  );
}
