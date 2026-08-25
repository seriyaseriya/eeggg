"use client";

import { useState, type CSSProperties } from "react";
import type { ExplorationAreaDefinition } from "@/features/exploration/logic/explorationTypes";

type ScrollingExplorationBackgroundProps = {
  definition: ExplorationAreaDefinition;
  isPaused: boolean;
  scrollEndPercent: number;
  scrollStartPercent: number;
  speedMultiplier: number;
};

export const ScrollingExplorationBackground = ({
  definition,
  isPaused,
  scrollEndPercent,
  scrollStartPercent,
  speedMultiplier,
}: ScrollingExplorationBackgroundProps) => {
  const [didImageFail, setDidImageFail] = useState(false);
  const [didImageLoad, setDidImageLoad] = useState(false);
  const durationSeconds = Math.max(1, definition.backgroundScrollDurationMs / 1000 / Math.max(1, speedMultiplier));
  const scrollSign = definition.backgroundScrollDirection === "right" ? 1 : -1;
  const backgroundStyle = {
    "--exploration-scroll-from": `${scrollSign * scrollStartPercent}%`,
    "--exploration-scroll-to": `${scrollSign * scrollEndPercent}%`,
    "--exploration-scroll-duration": `${durationSeconds}s`,
    animationPlayState: isPaused ? "paused" : "running",
  } as CSSProperties & Record<
    "--exploration-scroll-from" | "--exploration-scroll-to" | "--exploration-scroll-duration",
    string
  >;

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: definition.fallbackBackground,
      }}
    >
      {!didImageFail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt=""
          aria-hidden="true"
          className={[
            "exploration-scroll-background absolute bottom-0 left-0 h-full min-w-[130%] max-w-none object-cover object-[center_bottom]",
            didImageLoad ? "opacity-100" : "opacity-0",
          ].join(" ")}
          draggable={false}
          key={`${scrollStartPercent}-${scrollEndPercent}`}
          src={definition.backgroundImagePath}
          style={backgroundStyle}
          onError={() => {
            setDidImageFail(true);
          }}
          onLoad={() => {
            setDidImageLoad(true);
          }}
        />
      ) : null}
      <div className="absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-t from-[#2f612f]/30 to-transparent" />
      <style jsx>{`
        .exploration-scroll-background {
          animation-name: exploration-background-scroll;
          animation-duration: var(--exploration-scroll-duration);
          animation-timing-function: linear;
          animation-fill-mode: forwards;
          will-change: transform;
          transform: translate3d(0, 0, 0);
        }

        @keyframes exploration-background-scroll {
          from {
            transform: translate3d(var(--exploration-scroll-from), 0, 0);
          }
          to {
            transform: translate3d(var(--exploration-scroll-to), 0, 0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .exploration-scroll-background {
            animation-duration: calc(var(--exploration-scroll-duration) * 1.6);
          }
        }
      `}</style>
    </div>
  );
};
