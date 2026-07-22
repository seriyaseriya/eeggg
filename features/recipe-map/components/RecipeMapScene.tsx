"use client";

import { Html } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useRef, useState } from "react";
import { Vector3 } from "three";
import {
  RECIPE_MAP_DEFINITION,
  RECIPE_MAP_LANDMARKS,
  type RecipeMapLandmarkId,
} from "@/features/recipe-map/logic/recipeMapDefinition";
import { WorldFollowCamera } from "@/features/world/components/WorldFollowCamera";
import { WorldIllustrationObject } from "@/features/world/components/WorldIllustrationObject";
import { WorldWalkingPlayer } from "@/features/world/components/WorldWalkingPlayer";

const RecipeMapEnvironment = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[RECIPE_MAP_DEFINITION.ground.width, RECIPE_MAP_DEFINITION.ground.height]} />
      <meshStandardMaterial color={RECIPE_MAP_DEFINITION.ground.color} roughness={RECIPE_MAP_DEFINITION.ground.roughness} />
    </mesh>

    {RECIPE_MAP_DEFINITION.roads.map((road) => (
      <mesh key={road.id} position={road.position} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[road.width, road.length]} />
        <meshStandardMaterial color={road.color} roughness={road.roughness} />
      </mesh>
    ))}

    {RECIPE_MAP_DEFINITION.landmarks.map((landmark) => (
      <group key={landmark.id}>
        <WorldIllustrationObject
          height={landmark.height}
          position={[landmark.position.x, landmark.height / 2, landmark.position.z]}
          renderOrder={landmark.renderOrder}
          rotationY={landmark.rotationY}
          texturePath={landmark.texturePath}
          width={landmark.width}
        />
        <Html center distanceFactor={10} position={[landmark.position.x, landmark.height + 0.35, landmark.position.z]} transform={false}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
            {landmark.name}
          </div>
        </Html>
      </group>
    ))}

    {RECIPE_MAP_DEFINITION.colliders.map((collider) => (
      <mesh
        key={collider.id}
        position={[
          (collider.minX + collider.maxX) / 2,
          0.025,
          (collider.minZ + collider.maxZ) / 2,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[collider.maxX - collider.minX, collider.maxZ - collider.minZ]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0} />
      </mesh>
    ))}
  </group>
);

export { RECIPE_MAP_LANDMARKS };
export type { RecipeMapLandmarkId };

export const RecipeMapScene = ({
  isInteractionLocked = false,
  onInteractLandmark,
}: {
  isInteractionLocked?: boolean;
  onInteractLandmark: (landmarkId: RecipeMapLandmarkId) => void;
}) => {
  const playerPositionRef = useRef(new Vector3(...RECIPE_MAP_DEFINITION.playerSpawn));
  const [nearestLandmarkId, setNearestLandmarkId] = useState<string | null>(null);
  const nearestLandmark = RECIPE_MAP_DEFINITION.landmarks.find((landmark) => landmark.id === nearestLandmarkId) ?? null;

  return (
    <section className="relative h-full w-full overflow-hidden bg-[#8cb9d4]">
      <Canvas
        camera={{
          position: [...RECIPE_MAP_DEFINITION.camera.position],
          fov: RECIPE_MAP_DEFINITION.camera.fov,
          near: RECIPE_MAP_DEFINITION.camera.near,
          far: RECIPE_MAP_DEFINITION.camera.far,
        }}
        shadows
        className="h-full w-full"
        aria-label="レシピマップ3D移動エリア"
      >
        <color attach="background" args={[RECIPE_MAP_DEFINITION.sky.color]} />
        <fog attach="fog" args={[RECIPE_MAP_DEFINITION.sky.color, RECIPE_MAP_DEFINITION.sky.fogNear, RECIPE_MAP_DEFINITION.sky.fogFar]} />
        <ambientLight intensity={RECIPE_MAP_DEFINITION.lighting.ambientIntensity} />
        <directionalLight
          position={[...RECIPE_MAP_DEFINITION.lighting.directionalPosition]}
          intensity={RECIPE_MAP_DEFINITION.lighting.directionalIntensity}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <Suspense fallback={null}>
          <RecipeMapEnvironment />
          <WorldWalkingPlayer
            colliders={RECIPE_MAP_DEFINITION.colliders}
            initialPosition={RECIPE_MAP_DEFINITION.playerSpawn}
            interactionTargets={RECIPE_MAP_DEFINITION.landmarks}
            isInteractionLocked={isInteractionLocked}
            onInteract={(landmarkId) => onInteractLandmark(landmarkId as RecipeMapLandmarkId)}
            onNearestTargetChange={setNearestLandmarkId}
            outerRadius={RECIPE_MAP_DEFINITION.outerRadius}
            playerPositionRef={playerPositionRef}
            playerRadius={RECIPE_MAP_DEFINITION.playerRadius}
          />
          <WorldFollowCamera
            height={RECIPE_MAP_DEFINITION.camera.followHeight}
            playerPositionRef={playerPositionRef}
            trailingZ={RECIPE_MAP_DEFINITION.camera.trailingZ}
          />
          {nearestLandmark ? (
            <Html
              center
              distanceFactor={8}
              position={[nearestLandmark.position.x, nearestLandmark.height + 0.9, nearestLandmark.position.z]}
              transform={false}
            >
              <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-4 py-2 text-sm font-black text-[#3b2414] shadow-[0_4px_0_rgba(107,68,36,0.35)]">
                E しらべる
              </div>
            </Html>
          ) : null}
        </Suspense>
      </Canvas>
    </section>
  );
};
