"use client";

import type { MutableRefObject } from "react";
import { Vector3 } from "three";
import { WorldFollowCamera } from "@/features/world/components/WorldFollowCamera";

export const FOOD_TOWN_CAMERA = {
  height: 6.2,
  lookAtHeight: 0.72,
  position: [0, 6.2, 11.6] as const,
  trailingZ: 7,
  fov: 39,
  near: 0.1,
  far: 80,
};

export const FoodTownCamera = ({ playerPositionRef }: { playerPositionRef: MutableRefObject<Vector3> }) => (
  <WorldFollowCamera
    height={FOOD_TOWN_CAMERA.height}
    lookAtHeight={FOOD_TOWN_CAMERA.lookAtHeight}
    playerPositionRef={playerPositionRef}
    trailingZ={FOOD_TOWN_CAMERA.trailingZ}
  />
);
