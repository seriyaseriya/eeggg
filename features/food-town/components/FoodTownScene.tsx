"use client";

import { Html } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import { FoodTownCamera } from "@/features/food-town/components/FoodTownCamera";
import { FoodTownEnvironment } from "@/features/food-town/components/FoodTownEnvironment";
import { FoodTownPlayer } from "@/features/food-town/components/FoodTownPlayer";
import type { FoodTownInteractionTarget } from "@/features/food-town/logic/foodTownMovement";

export type FoodTownSceneFacility = FoodTownInteractionTarget & {
  name: string;
};

export const FoodTownScene = ({
  facilities,
  initialPlayerPosition = [0, 0, 4.8],
  isInteractionLocked = false,
  onInteractFacility,
  onPlayerPositionChange,
}: {
  facilities: readonly FoodTownSceneFacility[];
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onInteractFacility: (facilityId: string) => void;
  onPlayerPositionChange?: (position: readonly [number, number, number]) => void;
}) => {
  const playerPositionRef = useRef(new Vector3(...initialPlayerPosition));
  const [nearestFacilityId, setNearestFacilityId] = useState<string | null>(null);
  const nearestFacility = facilities.find((facility) => facility.id === nearestFacilityId) ?? null;

  useEffect(() => {
    if (!onPlayerPositionChange) return undefined;

    const emitPosition = () => {
      const position = playerPositionRef.current;
      onPlayerPositionChange([position.x, position.y, position.z]);
    };

    emitPosition();
    const intervalId = window.setInterval(emitPosition, 500);
    return () => window.clearInterval(intervalId);
  }, [onPlayerPositionChange]);

  return (
    <section className="relative h-full w-full overflow-hidden bg-[#6f9fc1]">
      <Canvas
        camera={{ position: [0, 7.2, 13.2], fov: 42, near: 0.1, far: 80 }}
        shadows
        className="h-full w-full"
        aria-label="フードタウン3D移動エリア"
      >
        <color attach="background" args={["#83b9d8"]} />
        <fog attach="fog" args={["#83b9d8", 18, 36]} />
        <ambientLight intensity={0.72} />
        <directionalLight position={[4, 8, 6]} intensity={1.25} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <Suspense fallback={null}>
          <FoodTownEnvironment />
          <FoodTownPlayer
            facilities={facilities}
            initialPosition={initialPlayerPosition}
            isInteractionLocked={isInteractionLocked}
            onInteract={onInteractFacility}
            onNearestFacilityChange={setNearestFacilityId}
            playerPositionRef={playerPositionRef}
          />
          <FoodTownCamera playerPositionRef={playerPositionRef} />
          {nearestFacility ? (
            <Html
              center
              distanceFactor={8}
              position={[nearestFacility.position.x, 2.2, nearestFacility.position.z]}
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
