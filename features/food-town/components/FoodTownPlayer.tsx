"use client";

import type { MutableRefObject } from "react";
import { Vector3 } from "three";
import { WorldWalkingPlayer, type WorldPlayerMotion } from "@/features/world/components/WorldWalkingPlayer";
import {
  FOOD_TOWN_COLLIDERS,
  FOOD_TOWN_OUTER_RADIUS,
  FOOD_TOWN_PLAYER_RADIUS,
  type FoodTownInteractionTarget,
} from "@/features/food-town/logic/foodTownMovement";

export type FoodTownPlayerMotion = WorldPlayerMotion;

export const FoodTownPlayer = ({
  facilities,
  isInteractionLocked,
  initialPosition = [0, 0, 4.8],
  onInteract,
  onNearestFacilityChange,
  playerPositionRef,
}: {
  facilities: readonly FoodTownInteractionTarget[];
  initialPosition?: readonly [number, number, number];
  isInteractionLocked: boolean;
  onInteract: (facilityId: string) => void;
  onNearestFacilityChange: (facilityId: string | null) => void;
  playerPositionRef: MutableRefObject<Vector3>;
}) => (
  <WorldWalkingPlayer
    colliders={FOOD_TOWN_COLLIDERS}
    initialPosition={initialPosition}
    interactionTargets={facilities}
    isInteractionLocked={isInteractionLocked}
    onInteract={onInteract}
    onNearestTargetChange={onNearestFacilityChange}
    outerRadius={FOOD_TOWN_OUTER_RADIUS}
    playerPositionRef={playerPositionRef}
    playerRadius={FOOD_TOWN_PLAYER_RADIUS}
  />
);
