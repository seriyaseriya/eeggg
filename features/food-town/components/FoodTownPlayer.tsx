"use client";

import type { MutableRefObject } from "react";
import { Vector3 } from "three";
import { WorldWalkingPlayer, type WorldPlayerMotion } from "@/features/world/components/WorldWalkingPlayer";
import {
  FOOD_TOWN_COLLIDERS,
  FOOD_TOWN_OUTER_RADIUS,
  FOOD_TOWN_PLAYER_RADIUS,
  type FoodTownCollider,
  type FoodTownInteractionTarget,
} from "@/features/food-town/logic/foodTownMovement";

export type FoodTownPlayerMotion = WorldPlayerMotion;

export const FoodTownPlayer = ({
  colliders = FOOD_TOWN_COLLIDERS,
  interactionTargets,
  isInteractionLocked,
  initialPosition = [0, 0, 4.8],
  onInteract,
  onNearestInteractionChange,
  playerPositionRef,
}: {
  colliders?: readonly FoodTownCollider[];
  interactionTargets: readonly FoodTownInteractionTarget[];
  initialPosition?: readonly [number, number, number];
  isInteractionLocked: boolean;
  onInteract: (targetId: string) => void;
  onNearestInteractionChange: (targetId: string | null) => void;
  playerPositionRef: MutableRefObject<Vector3>;
}) => (
  <WorldWalkingPlayer
    colliders={colliders}
    initialPosition={initialPosition}
    interactionTargets={interactionTargets}
    isInteractionLocked={isInteractionLocked}
    onInteract={onInteract}
    onNearestTargetChange={onNearestInteractionChange}
    outerRadius={FOOD_TOWN_OUTER_RADIUS}
    playerPositionRef={playerPositionRef}
    playerRadius={FOOD_TOWN_PLAYER_RADIUS}
  />
);
