"use client";

import { Billboard, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import type { DungeonEnemySymbolDefinition } from "@/features/dungeon/logic/dungeonDefinition";
import type { FoodId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import { clampWorldPointToMovementBounds, type WorldMovementBounds } from "@/features/world/logic/worldMovement";

export type DungeonEnemySymbolAiState = "idle" | "chase" | "return";

export type DungeonEnemySymbolRuntime = {
  encounterRandomRolls: readonly [number, number];
  firstFoodId: FoodId;
  aiState: DungeonEnemySymbolAiState;
  chaseElapsedSeconds: number;
  isChasing: boolean;
  position: { x: number; z: number };
  spawnPosition: { x: number; z: number };
};

const moveToward = ({
  current,
  delta,
  movementBounds,
  radius,
  speed,
  target,
}: {
  current: { x: number; z: number };
  delta: number;
  movementBounds?: WorldMovementBounds;
  radius: number;
  speed: number;
  target: { x: number; z: number };
}) => {
  const distance = Math.hypot(target.x - current.x, target.z - current.z);
  if (distance <= 0.001) return target;
  const step = Math.min(distance, speed * delta);
  return clampWorldPointToMovementBounds({
    x: current.x + ((target.x - current.x) / distance) * step,
    z: current.z + ((target.z - current.z) / distance) * step,
  }, movementBounds, radius);
};

export const DungeonEnemySymbol = ({
  isInteractionLocked,
  firstFoodId,
  encounterRandomRolls,
  initialPosition,
  movementBounds,
  onRuntimeChange,
  playerPositionRef,
  symbol,
}: {
  firstFoodId: FoodId;
  encounterRandomRolls: readonly [number, number];
  initialPosition: { x: number; z: number };
  isInteractionLocked: boolean;
  movementBounds?: WorldMovementBounds;
  onRuntimeChange: (symbolId: string, runtime: DungeonEnemySymbolRuntime) => void;
  playerPositionRef: MutableRefObject<{ x: number; z: number }>;
  symbol: DungeonEnemySymbolDefinition;
}) => {
  const runtimeRef = useRef<DungeonEnemySymbolRuntime>({
    encounterRandomRolls,
    firstFoodId,
    aiState: "idle",
    chaseElapsedSeconds: 0,
    isChasing: false,
    position: { ...initialPosition },
    spawnPosition: { ...initialPosition },
  });
  const portrait = resolveFoodPortrait(firstFoodId, symbol.displayName);
  const texture = useTexture(portrait.portraitSrc);
  const groupRef = useRef<Group>(null);
  const width = symbol.width ?? 1.55;
  const height = symbol.height ?? 2.0;
  const chaseStartDistance = symbol.chaseStartDistance ?? 11.5;
  const chaseStopDistance = symbol.chaseStopDistance ?? 14;
  const chaseDurationSeconds = symbol.chaseDurationSeconds ?? 3;
  const chaseSpeed = symbol.chaseSpeed ?? 3.4;
  const returnSpeed = symbol.returnSpeed ?? chaseSpeed;

  useEffect(() => {
    runtimeRef.current = {
      ...runtimeRef.current,
      encounterRandomRolls,
      firstFoodId,
      aiState: "idle",
      chaseElapsedSeconds: 0,
      isChasing: false,
      position: { ...initialPosition },
      spawnPosition: { ...initialPosition },
    };
    onRuntimeChange(symbol.id, runtimeRef.current);
  }, [encounterRandomRolls, firstFoodId, initialPosition, onRuntimeChange, symbol.id]);

  useFrame((_, delta) => {
    const runtime = runtimeRef.current;
    const enemyPosition = runtime.position;
    const playerPosition = playerPositionRef.current;
    const distance = Math.hypot(playerPosition.x - enemyPosition.x, playerPosition.z - enemyPosition.z);

    if (isInteractionLocked) {
      runtimeRef.current = { ...runtime, isChasing: false };
      onRuntimeChange(symbol.id, runtimeRef.current);
      groupRef.current?.position.set(runtimeRef.current.position.x, 0, runtimeRef.current.position.z);
      return;
    }

    if (runtime.aiState === "idle") {
      if (distance <= chaseStartDistance) {
        runtimeRef.current = { ...runtime, aiState: "chase", chaseElapsedSeconds: 0, isChasing: true };
      } else {
        runtimeRef.current = { ...runtime, isChasing: false };
      }
    } else if (runtime.aiState === "chase") {
      const chaseElapsedSeconds = runtime.chaseElapsedSeconds + delta;
      const shouldReturn = chaseElapsedSeconds >= chaseDurationSeconds || distance > chaseStopDistance;
      if (shouldReturn) {
        runtimeRef.current = {
          ...runtime,
          aiState: "return",
          chaseElapsedSeconds,
          isChasing: false,
        };
      } else {
        const next = moveToward({
          current: enemyPosition,
          delta,
          movementBounds,
          radius: symbol.radius,
          speed: chaseSpeed,
          target: { x: playerPosition.x, z: playerPosition.z },
        });
        runtimeRef.current = {
          ...runtime,
          aiState: "chase",
          chaseElapsedSeconds,
          isChasing: true,
          position: next,
        };
      }
    } else {
      const returnDistance = Math.hypot(runtime.spawnPosition.x - enemyPosition.x, runtime.spawnPosition.z - enemyPosition.z);
      if (returnDistance <= 0.05) {
        runtimeRef.current = {
          ...runtime,
          aiState: "idle",
          chaseElapsedSeconds: 0,
          isChasing: false,
          position: { ...runtime.spawnPosition },
        };
      } else {
        const next = moveToward({
          current: enemyPosition,
          delta,
          movementBounds,
          radius: symbol.radius,
          speed: returnSpeed,
          target: runtime.spawnPosition,
        });
        runtimeRef.current = {
          ...runtime,
          aiState: "return",
          isChasing: false,
          position: next,
        };
      }
    }

    onRuntimeChange(symbol.id, runtimeRef.current);
    groupRef.current?.position.set(runtimeRef.current.position.x, 0, runtimeRef.current.position.z);
  });

  return (
    <group ref={groupRef} position={[initialPosition.x, 0, initialPosition.z]}>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[Math.max(0.46, symbol.radius * 0.58), 24]} />
        <meshBasicMaterial color="#5f2a35" opacity={0.18} transparent depthWrite={false} />
      </mesh>
      <Billboard follow>
        <mesh position={[0, height / 2, 0]} renderOrder={5}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial alphaTest={0.08} map={texture} transparent />
        </mesh>
      </Billboard>
    </group>
  );
};
