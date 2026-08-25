"use client";

import type { CSSProperties, RefObject } from "react";
import { HERO_PLAYER_SPRITE_SRC } from "@/features/player/logic/heroPlayerSprite";
import type { Stage2DFacing, Stage2DPoint } from "@/features/stage-2d/logic/stage2DDefinition";
import { getStage2DEntityZIndex } from "@/features/stage-2d/logic/stage2DRendering";
import { PLAYER_WALK_ANIMATION_DURATION_SECONDS } from "@/features/world/logic/playerWalkAnimation";

const PLAYER_SPRITE_HEIGHT = 128;

export const Stage2DPlayer = ({
  elementRef,
  facing,
  isMoving,
  position,
  scale = 1,
  visualElementRef,
}: {
  elementRef?: RefObject<HTMLDivElement | null>;
  facing: Stage2DFacing;
  isMoving: boolean;
  position: Stage2DPoint;
  scale?: number;
  visualElementRef?: RefObject<HTMLDivElement | null>;
}) => {
  const positionStyle = {
    left: 0,
    top: 0,
    transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
    zIndex: getStage2DEntityZIndex(position.y),
  } satisfies CSSProperties;
  const visualStyle = {
    transform: `translate(-50%, -100%) scale(${scale}) scaleX(${facing === "left" ? -1 : 1})`,
  } satisfies CSSProperties;

  return (
    <div ref={elementRef} className="absolute pointer-events-none will-change-transform" style={positionStyle}>
      <style>
        {`
          @keyframes stage2d-player-walk {
            0%, 100% { transform: translateY(0) rotate(0deg) scaleY(1); }
            25% { transform: translateY(-10px) rotate(3.15deg) scaleY(1.025); }
            50% { transform: translateY(0) rotate(0deg) scaleY(1); }
            75% { transform: translateY(-10px) rotate(-3.15deg) scaleY(0.975); }
          }
          @keyframes stage2d-player-shadow-walk {
            0%, 100% { transform: translateX(-50%) translateY(-0.5rem) scale(1); }
            25%, 75% { transform: translateX(-50%) translateY(-0.5rem) scale(0.9); }
            50% { transform: translateX(-50%) translateY(-0.5rem) scale(1); }
          }
        `}
      </style>
      <div ref={visualElementRef} className="absolute left-0 top-0 will-change-transform" style={visualStyle}>
        <div
          className="absolute left-1/2 top-full h-5 w-20 rounded-full bg-[#3b2414]/20 blur-[1px]"
          style={{
            animation: isMoving
              ? `stage2d-player-shadow-walk ${PLAYER_WALK_ANIMATION_DURATION_SECONDS}s linear infinite`
              : undefined,
            transform: "translateX(-50%) translateY(-0.5rem)",
          }}
        />
        <div
          aria-label="タマゴゥ"
          className="relative bg-contain bg-center bg-no-repeat drop-shadow-[0_8px_8px_rgba(59,36,20,0.22)]"
          role="img"
          style={{
            animation: isMoving
              ? `stage2d-player-walk ${PLAYER_WALK_ANIMATION_DURATION_SECONDS}s linear infinite`
              : undefined,
            backgroundImage: `url(${HERO_PLAYER_SPRITE_SRC})`,
            height: PLAYER_SPRITE_HEIGHT,
            width: PLAYER_SPRITE_HEIGHT,
          }}
        />
      </div>
    </div>
  );
};
