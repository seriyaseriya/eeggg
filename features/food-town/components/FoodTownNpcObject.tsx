"use client";

import { Html, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useRef } from "react";
import { Group, Mesh, Vector3 } from "three";
import type { FoodTownNpcDefinition } from "@/features/food-town/logic/foodTownEnvironmentDefinitions";
import {
  moveFoodTownNpcTowardWaypoint,
  resolveNpcPlayerOverlap,
  syncFoodTownNpcRuntimeState,
  type FoodTownNpcRuntimeState,
} from "@/features/food-town/logic/foodTownNpcMovement";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";

export const FoodTownNpcObject = ({
  isInteractionLocked,
  isSelected,
  npc,
  runtime,
  playerPositionRef,
}: {
  isInteractionLocked: boolean;
  isSelected: boolean;
  npc: FoodTownNpcDefinition;
  playerPositionRef: MutableRefObject<Vector3>;
  runtime: FoodTownNpcRuntimeState;
}) => {
  const baseWidth = npc.width ?? 0.78;
  const baseHeight = npc.height ?? 1.04;
  const width = baseWidth * npc.visualScale;
  const height = baseHeight * npc.visualScale;
  const shadowRadius = Math.min(0.72, Math.max(0.48, width * 0.3));
  const visualOffsetY = npc.visualOffsetY ?? 0;
  const portrait = resolveFoodPortrait(npc.foodId, npc.name);
  const texture = useTexture(portrait.portraitSrc);
  const groupRef = useRef<Group>(null);
  const bodyRef = useRef<Mesh>(null);
  const positionRef = useRef({ x: npc.position[0], z: npc.position[2] });
  const walkTimeRef = useRef(0);

  useFrame((_, delta) => {
    const playerPosition = {
      x: playerPositionRef.current.x,
      z: playerPositionRef.current.z,
    };

    if (!isInteractionLocked) {
      const next = moveFoodTownNpcTowardWaypoint({
        delta,
        npc,
        playerPosition,
        position: positionRef.current,
        runtime,
      });
      positionRef.current = next;
      syncFoodTownNpcRuntimeState(npc, runtime, next);
    } else {
      const resolved = resolveNpcPlayerOverlap({
        npc,
        playerPosition,
        position: positionRef.current,
        runtime,
      });
      if (resolved !== positionRef.current) {
        positionRef.current = resolved;
        syncFoodTownNpcRuntimeState(npc, runtime, resolved);
      }
    }

    groupRef.current?.position.set(positionRef.current.x, npc.position[1], positionRef.current.z);

    const isWalking = !isInteractionLocked && npc.walk !== undefined && runtime.waitTimeRemaining === 0;
    if (isWalking) walkTimeRef.current += delta;
    const walkPhase = walkTimeRef.current * 9;
    if (bodyRef.current) {
      bodyRef.current.position.y = height / 2 + visualOffsetY + (isWalking ? Math.abs(Math.sin(walkPhase)) * 0.045 : 0);
      bodyRef.current.rotation.z = isWalking ? Math.sin(walkPhase) * 0.035 : 0;
    }
  });

  return (
    <group ref={groupRef} position={npc.position} rotation={[0, npc.rotationY ?? 0, 0]}>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[shadowRadius, 24]} />
        <meshBasicMaterial color="#2b1b10" opacity={0.18} transparent />
      </mesh>
      <mesh ref={bodyRef} position={[0, height / 2 + visualOffsetY, 0]} renderOrder={3}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial alphaTest={0.08} map={texture} transparent />
      </mesh>
      {isSelected ? (
        <Html center distanceFactor={11} position={[0, height + visualOffsetY + 0.28, 0]} transform={false}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4]/90 px-3 py-1 text-[11px] font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.28)]">
            {npc.name}
            <span className="ml-2 text-[#7a4a25]">E はなす</span>
          </div>
        </Html>
      ) : null}
    </group>
  );
};
