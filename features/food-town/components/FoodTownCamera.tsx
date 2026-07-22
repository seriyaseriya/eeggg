"use client";

import type { MutableRefObject } from "react";
import { Vector3 } from "three";
import { WorldFollowCamera } from "@/features/world/components/WorldFollowCamera";

export const FoodTownCamera = ({ playerPositionRef }: { playerPositionRef: MutableRefObject<Vector3> }) => (
  <WorldFollowCamera playerPositionRef={playerPositionRef} />
);
