"use client";

import { Html } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Vector3 } from "three";
import { DialogueOverlay } from "@/features/dialogue/components/DialogueOverlay";
import { FoodTownCamera, FOOD_TOWN_CAMERA } from "@/features/food-town/components/FoodTownCamera";
import { FoodTownEnvironment } from "@/features/food-town/components/FoodTownEnvironment";
import { FoodTownPlayer } from "@/features/food-town/components/FoodTownPlayer";
import { getFoodTownDialogue } from "@/features/food-town/logic/foodTownDialogues";
import { FOOD_TOWN_VISIBLE_NPC_DEFINITIONS } from "@/features/food-town/logic/foodTownEnvironmentDefinitions";
import {
  createFoodTownNpcRuntimeState,
  type FoodTownNpcRuntimeState,
} from "@/features/food-town/logic/foodTownNpcMovement";
import { FOOD_TOWN_COLLIDERS, type FoodTownInteractionTarget } from "@/features/food-town/logic/foodTownMovement";

export type FoodTownSceneFacility = FoodTownInteractionTarget & {
  name: string;
};

const getNpcIdFromInteractionId = (targetId: string | null) =>
  targetId?.startsWith("npc:") ? targetId.slice("npc:".length) : null;

const getFoodTownFacilityPrompt = (facility: FoodTownSceneFacility) =>
  ["hero_home", "mayor_house", "bakery", "researcher", "inn"].includes(facility.id) ? "入る" : "調べる";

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
  const [npcRuntimeMap] = useState(
    () => new Map<string, FoodTownNpcRuntimeState>(
      FOOD_TOWN_VISIBLE_NPC_DEFINITIONS.map((npc) => [npc.id, createFoodTownNpcRuntimeState(npc)]),
    ),
  );
  const [nearestInteractionId, setNearestInteractionId] = useState<string | null>(null);
  const [activeDialogueNpcId, setActiveDialogueNpcId] = useState<string | null>(null);
  const selectedNpcId = getNpcIdFromInteractionId(nearestInteractionId);
  const nearestFacility = facilities.find((facility) => facility.id === nearestInteractionId) ?? null;
  const activeDialogueNpc = FOOD_TOWN_VISIBLE_NPC_DEFINITIONS.find((npc) => npc.id === activeDialogueNpcId) ?? null;
  const activeDialogue = activeDialogueNpc ? getFoodTownDialogue(activeDialogueNpc.dialogueId) : null;
  const isLocalInteractionLocked = isInteractionLocked || activeDialogueNpc !== null;
  const foodTownColliders = useMemo(
    () => [...FOOD_TOWN_COLLIDERS, ...Array.from(npcRuntimeMap.values()).map((runtime) => runtime.collider)],
    [npcRuntimeMap],
  );
  const interactionTargets = useMemo(
    () => [...facilities, ...Array.from(npcRuntimeMap.values()).map((runtime) => runtime.interactionTarget)],
    [facilities, npcRuntimeMap],
  );

  const handleInteract = (targetId: string) => {
    const npcId = getNpcIdFromInteractionId(targetId);
    if (npcId) {
      if (FOOD_TOWN_VISIBLE_NPC_DEFINITIONS.some((npc) => npc.id === npcId)) {
        setActiveDialogueNpcId(npcId);
      }
      return;
    }

    onInteractFacility(targetId);
  };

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
        camera={{
          far: FOOD_TOWN_CAMERA.far,
          fov: FOOD_TOWN_CAMERA.fov,
          near: FOOD_TOWN_CAMERA.near,
          position: FOOD_TOWN_CAMERA.position,
        }}
        shadows
        className="h-full w-full"
        aria-label="フードタウン3D移動エリア"
      >
        <color attach="background" args={["#83b9d8"]} />
        <fog attach="fog" args={["#83b9d8", 18, 36]} />
        <ambientLight intensity={0.72} />
        <directionalLight position={[4, 8, 6]} intensity={1.25} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <Suspense fallback={null}>
          <FoodTownEnvironment
            isInteractionLocked={isLocalInteractionLocked}
            npcRuntimes={npcRuntimeMap}
            playerPositionRef={playerPositionRef}
            selectedNpcId={activeDialogueNpc ? null : selectedNpcId}
          />
          <FoodTownPlayer
            colliders={foodTownColliders}
            initialPosition={initialPlayerPosition}
            interactionTargets={interactionTargets}
            isInteractionLocked={isLocalInteractionLocked}
            onInteract={handleInteract}
            onNearestInteractionChange={setNearestInteractionId}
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
                {getFoodTownFacilityPrompt(nearestFacility)}
              </div>
            </Html>
          ) : null}
        </Suspense>
      </Canvas>
      {activeDialogue ? (
        <DialogueOverlay
          key={activeDialogue.id}
          dialogue={activeDialogue}
          onComplete={() => setActiveDialogueNpcId(null)}
        />
      ) : null}
    </section>
  );
};
