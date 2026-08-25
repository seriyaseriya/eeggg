"use client";

import { Billboard, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";
import { Group, Mesh, Vector3 } from "three";
import {
  getNearestWorldInteractionTarget,
  clampWorldPointToMovementBounds,
  normalizeWorldMovement,
  resolveWorldMovement,
  type WorldCollider,
  type WorldInteractionTarget,
  type WorldMovementBounds,
  type WorldPoint,
} from "@/features/world/logic/worldMovement";
import { HERO_PLAYER_SPRITE_SRC } from "@/features/player/logic/heroPlayerSprite";
import { PLAYER_WALK_ANIMATION } from "@/features/world/logic/playerWalkAnimation";
import { DEFAULT_PLAYER_SPEED_UNITS_PER_SECOND } from "@/features/world/logic/worldPlayerMovement";

const PLAYER_SPRITE_HEIGHT = 1.5;

const movementKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);

export type WorldPlayerMotion = {
  isMoving: boolean;
  facing: "up" | "down" | "left" | "right";
};

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const getMovementFromKeys = (keys: ReadonlySet<string>): WorldPoint => ({
  x: (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0),
  z: (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0),
});

const getFacingFromMovement = (
  movement: WorldPoint,
  currentFacing: WorldPlayerMotion["facing"],
): WorldPlayerMotion["facing"] => {
  if (Math.abs(movement.x) > Math.abs(movement.z)) return movement.x > 0 ? "right" : "left";
  if (movement.z !== 0) return movement.z > 0 ? "down" : "up";
  return currentFacing;
};

export const WorldWalkingPlayer = ({
  colliders,
  initialPosition,
  interactionTargets,
  isInteractionLocked,
  movementBounds,
  onInteract,
  onNearestTargetChange,
  outerRadius,
  playerPositionRef,
  playerRadius,
  speed = DEFAULT_PLAYER_SPEED_UNITS_PER_SECOND,
}: {
  colliders: readonly WorldCollider[];
  initialPosition: readonly [number, number, number];
  interactionTargets: readonly WorldInteractionTarget[];
  isInteractionLocked: boolean;
  movementBounds?: WorldMovementBounds;
  onInteract: (targetId: string) => void;
  onNearestTargetChange: (targetId: string | null) => void;
  outerRadius: number;
  playerPositionRef: MutableRefObject<Vector3>;
  playerRadius: number;
  speed?: number;
}) => {
  const texture = useTexture(HERO_PLAYER_SPRITE_SRC);
  const groupRef = useRef<Group>(null);
  const spriteMotionRef = useRef<Group>(null);
  const shadowRef = useRef<Mesh>(null);
  const pressedKeysRef = useRef(new Set<string>());
  const nearestTargetIdRef = useRef<string | null>(null);
  const motionRef = useRef<WorldPlayerMotion>({ isMoving: false, facing: "down" });
  const walkTimeRef = useRef(0);
  const textureImage = texture.image as { width?: number; height?: number } | undefined;
  const spriteAspect = textureImage?.width && textureImage.height ? textureImage.width / textureImage.height : 1;
  const spriteWidth = PLAYER_SPRITE_HEIGHT * spriteAspect;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isKeyboardInputTarget(event.target)) return;

      const key = event.key.toLowerCase();
      if (key === "e" || key === "enter") {
        if (nearestTargetIdRef.current && !isInteractionLocked) {
          event.preventDefault();
          onInteract(nearestTargetIdRef.current);
        }
        return;
      }

      if (!movementKeys.has(key)) return;

      event.preventDefault();
      pressedKeysRef.current.add(key);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!movementKeys.has(key)) return;

      event.preventDefault();
      pressedKeysRef.current.delete(key);
    };

    const handleWindowBlur = () => {
      pressedKeysRef.current.clear();
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp, { passive: false });
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isInteractionLocked, onInteract]);

  useFrame((_, delta) => {
    if (isInteractionLocked) {
      pressedKeysRef.current.clear();
    }

    const movement = isInteractionLocked
      ? { x: 0, z: 0 }
      : normalizeWorldMovement(getMovementFromKeys(pressedKeysRef.current));
    const isMoving = movement.x !== 0 || movement.z !== 0;
    motionRef.current = {
      isMoving,
      facing: getFacingFromMovement(movement, motionRef.current.facing),
    };

    const current = clampWorldPointToMovementBounds({
      x: playerPositionRef.current.x,
      z: playerPositionRef.current.z,
    }, movementBounds, playerRadius);
    const next =
      movement.x === 0 && movement.z === 0
        ? current
        : resolveWorldMovement({
            colliders,
            current,
            movementBounds,
            next: {
              x: current.x + movement.x * speed * delta,
              z: current.z + movement.z * speed * delta,
            },
            outerRadius,
            playerRadius,
          });

    playerPositionRef.current.set(next.x, 0, next.z);
    groupRef.current?.position.set(next.x, 0, next.z);

    const nearestTargetId = isInteractionLocked
      ? null
      : getNearestWorldInteractionTarget(next, interactionTargets)?.id ?? null;
    if (nearestTargetIdRef.current !== nearestTargetId) {
      nearestTargetIdRef.current = nearestTargetId;
      onNearestTargetChange(nearestTargetId);
    }

    if (isMoving) {
      walkTimeRef.current += delta;
    } else {
      walkTimeRef.current = 0;
    }

    const walkPhase = walkTimeRef.current * PLAYER_WALK_ANIMATION.phasePerSecond;
    const bounce = isMoving
      ? Math.abs(Math.sin(walkPhase)) * PLAYER_WALK_ANIMATION.bounceUnits
      : Math.sin(walkTimeRef.current * 2) * PLAYER_WALK_ANIMATION.idleBobUnits;
    const tilt = isMoving ? Math.sin(walkPhase) * PLAYER_WALK_ANIMATION.tiltRadians : 0;
    const stretch = isMoving ? 1 + Math.sin(walkPhase) * PLAYER_WALK_ANIMATION.stretch : 1;
    const facingScale = motionRef.current.facing === "left" ? -1 : 1;

    if (spriteMotionRef.current) {
      spriteMotionRef.current.position.y = bounce;
      spriteMotionRef.current.rotation.z = tilt * facingScale;
      spriteMotionRef.current.scale.set(facingScale, stretch, 1);
    }

    if (shadowRef.current) {
      const shadowScale = isMoving ? 1 - bounce * PLAYER_WALK_ANIMATION.shadowBounceScale : 1;
      shadowRef.current.scale.set(0.58 * shadowScale, 0.32 * shadowScale, 1);
    }
  });

  return (
    <group ref={groupRef} position={initialPosition}>
      <mesh ref={shadowRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#3b2414" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <Billboard follow>
        <group ref={spriteMotionRef}>
          <mesh position={[0, PLAYER_SPRITE_HEIGHT / 2, 0]} castShadow>
            <planeGeometry args={[spriteWidth, PLAYER_SPRITE_HEIGHT]} />
            <meshBasicMaterial map={texture} transparent alphaTest={0.08} />
          </mesh>
        </group>
      </Billboard>
    </group>
  );
};
