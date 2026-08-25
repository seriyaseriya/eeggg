"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useRef } from "react";
import { MathUtils, Vector3 } from "three";

const desiredCameraPosition = new Vector3();
const cameraLookAt = new Vector3();
const viewDirection = new Vector3();

export type WorldFollowCameraHorizontalClamp = {
  centerX: number;
  width: number;
  framingZ?: number;
};

const clampCameraXToContent = ({
  aspect,
  cameraX,
  cameraZ,
  clamp,
  fov,
  height,
  lookAtHeight,
  lookAtZ,
}: {
  aspect: number;
  cameraX: number;
  cameraZ: number;
  clamp: WorldFollowCameraHorizontalClamp;
  fov: number;
  height: number;
  lookAtHeight: number;
  lookAtZ: number;
}) => {
  const contentHalfWidth = clamp.width / 2;
  const fallbackDistance = Math.hypot(height - lookAtHeight, cameraZ - lookAtZ);
  viewDirection.set(0, lookAtHeight - height, lookAtZ - cameraZ).normalize();
  const framingDistance =
    clamp.framingZ !== undefined && Math.abs(viewDirection.z) > 0.0001
      ? (clamp.framingZ - cameraZ) / viewDirection.z
      : fallbackDistance;
  const visibleDistance = framingDistance > 0 ? framingDistance : fallbackDistance;
  const horizontalFov = 2 * Math.atan(Math.tan(MathUtils.degToRad(fov) / 2) * aspect);
  const visibleHalfWidth = Math.tan(horizontalFov / 2) * visibleDistance;
  const minX = clamp.centerX - contentHalfWidth + visibleHalfWidth;
  const maxX = clamp.centerX + contentHalfWidth - visibleHalfWidth;

  if (minX > maxX) return clamp.centerX;
  return MathUtils.clamp(cameraX, minX, maxX);
};

export const WorldFollowCamera = ({
  fixedLookAtZ,
  fixedZ,
  followZStrength = 1,
  height = 7.2,
  horizontalClamp,
  lookAtHeight = 0.75,
  playerPositionRef,
  resetKey,
  trailingZ = 8.4,
}: {
  playerPositionRef: MutableRefObject<Vector3>;
  fixedLookAtZ?: number;
  fixedZ?: number;
  followZStrength?: number;
  height?: number;
  horizontalClamp?: WorldFollowCameraHorizontalClamp;
  lookAtHeight?: number;
  resetKey?: string | number;
  trailingZ?: number;
}) => {
  const { camera, size } = useThree();
  const previousResetKeyRef = useRef<string | number | undefined>(undefined);

  useFrame((_, delta) => {
    const playerPosition = playerPositionRef.current;
    const cameraZ = fixedZ ?? playerPosition.z * followZStrength + trailingZ;
    const lookAtZ = fixedLookAtZ ?? playerPosition.z * followZStrength;
    const cameraX = horizontalClamp
      ? clampCameraXToContent({
          aspect: size.width / size.height,
          cameraX: playerPosition.x,
          cameraZ,
          clamp: horizontalClamp,
          fov: "fov" in camera ? camera.fov : 50,
          height,
          lookAtHeight,
          lookAtZ,
        })
      : playerPosition.x;
    desiredCameraPosition.set(cameraX, height, cameraZ);
    cameraLookAt.set(cameraX, lookAtHeight, lookAtZ);

    if (previousResetKeyRef.current !== resetKey) {
      previousResetKeyRef.current = resetKey;
      camera.position.copy(desiredCameraPosition);
      camera.lookAt(cameraLookAt);
      return;
    }

    camera.position.lerp(desiredCameraPosition, 1 - Math.pow(0.001, delta));
    camera.lookAt(cameraLookAt);
  });

  return null;
};
