"use client";

import type { CSSProperties } from "react";
import type { ExplorationAreaDefinition } from "@/features/exploration/logic/explorationTypes";

type ExplorationWalkingCharacterProps = {
  definition: ExplorationAreaDefinition;
  isWalking: boolean;
};

export const ExplorationWalkingCharacter = ({
  definition,
  isWalking,
}: ExplorationWalkingCharacterProps) => {
  const characterStyle = {
    "--exploration-character-height": `${definition.heroHeightPercent}%`,
    "--exploration-character-left": `${definition.heroXPercent}%`,
    "--exploration-character-start-left": `${definition.heroStartXPercent ?? definition.heroXPercent}%`,
    "--exploration-character-bottom": `${definition.heroBottomPercent}%`,
    "--exploration-character-travel-duration": `${definition.walkingDurationMs}ms`,
  } as CSSProperties & Record<
    "--exploration-character-height" | "--exploration-character-left" | "--exploration-character-start-left" | "--exploration-character-bottom" | "--exploration-character-travel-duration",
    string
  >;

  return (
    <div
      className={["exploration-character-container pointer-events-none absolute z-20", isWalking ? "is-walking" : ""].join(" ")}
      style={{
        bottom: "var(--exploration-character-bottom)",
        height: "var(--exploration-character-height)",
        left: "var(--exploration-character-left)",
        transform: "translateX(-50%)",
        ...characterStyle,
      }}
    >
      <div className={["exploration-character-shadow absolute bottom-[1%] left-1/2 h-[10%] w-[64%] -translate-x-1/2 rounded-full bg-[#1f2a1b]/35 blur-[2px]", isWalking ? "is-walking" : ""].join(" ")} />
      <div className={["relative z-10 h-full w-auto", definition.backgroundScrollDirection === "right" ? "scale-x-[-1]" : ""].join(" ")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={definition.heroAlt}
          className={[
            "exploration-character h-full w-auto select-none object-contain drop-shadow-[0_10px_12px_rgba(31,24,18,0.25)]",
            isWalking ? "is-walking" : "",
          ].join(" ")}
          draggable={false}
          src={definition.heroImagePath}
        />
      </div>
      <style jsx>{`
        .exploration-character.is-walking {
          animation: exploration-character-walk 0.4s ease-in-out infinite;
          transform-origin: 50% 88%;
        }

        .exploration-character-shadow.is-walking {
          animation: exploration-character-shadow 0.4s ease-in-out infinite;
        }

        @keyframes exploration-character-walk {
          0%,
          100% {
            transform: translate3d(0, 0, 0) rotate(-1.2deg);
          }
          50% {
            transform: translate3d(0, -4px, 0) rotate(1.2deg);
          }
        }

        @keyframes exploration-character-shadow {
          0%,
          100% {
            transform: translateX(-50%) scaleX(1);
            opacity: 0.34;
          }
          50% {
            transform: translateX(-50%) scaleX(0.9);
            opacity: 0.24;
          }
        }

        .exploration-character-container.is-walking {
          animation: ${isWalking ? "exploration-character-travel var(--exploration-character-travel-duration, 2.5s) linear both" : "none"};
        }

        @keyframes exploration-character-travel {
          from {
            left: var(--exploration-character-start-left);
          }
          to {
            left: var(--exploration-character-left);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .exploration-character.is-walking {
            animation-duration: 0.8s;
          }
        }
      `}</style>
    </div>
  );
};
