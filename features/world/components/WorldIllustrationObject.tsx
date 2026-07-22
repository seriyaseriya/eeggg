"use client";

import { useTexture } from "@react-three/drei";

export type WorldIllustrationObjectProps = {
  texturePath: string;
  position: readonly [number, number, number];
  rotationY?: number;
  width: number;
  height: number;
  renderOrder?: number;
};

export const WorldIllustrationObject = ({
  height,
  position,
  renderOrder = 0,
  rotationY = 0,
  texturePath,
  width,
}: WorldIllustrationObjectProps) => {
  const texture = useTexture(texturePath);

  return (
    <mesh position={position} renderOrder={renderOrder} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial alphaTest={0.08} map={texture} transparent />
    </mesh>
  );
};
