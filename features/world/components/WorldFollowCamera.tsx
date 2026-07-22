"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { Vector3 } from "three";

const desiredCameraPosition = new Vector3();
const cameraLookAt = new Vector3();

export const WorldFollowCamera = ({
  height = 7.2,
  lookAtHeight = 0.75,
  playerPositionRef,
  trailingZ = 8.4,
}: {
  playerPositionRef: MutableRefObject<Vector3>;
  height?: number;
  lookAtHeight?: number;
  trailingZ?: number;
}) => {
  const { camera } = useThree();

  useFrame((_, delta) => {
    const playerPosition = playerPositionRef.current;
    desiredCameraPosition.set(playerPosition.x, height, playerPosition.z + trailingZ);
    cameraLookAt.set(playerPosition.x, lookAtHeight, playerPosition.z);
    camera.position.lerp(desiredCameraPosition, 1 - Math.pow(0.001, delta));
    camera.lookAt(cameraLookAt);
  });

  return null;
};
