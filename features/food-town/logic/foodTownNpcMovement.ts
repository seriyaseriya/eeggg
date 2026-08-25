import type { FoodTownNpcDefinition } from "@/features/food-town/logic/foodTownEnvironmentDefinitions";
import type { FoodTownCollider, FoodTownInteractionTarget, FoodTownPoint } from "@/features/food-town/logic/foodTownMovement";

export type FoodTownNpcRuntimeState = {
  collider: FoodTownCollider;
  interactionTarget: FoodTownInteractionTarget;
  position: FoodTownPoint;
  previousSafePosition: FoodTownPoint;
  resumeDelayRemaining: number;
  waitTimeRemaining: number;
  waypointIndex: number;
};

export const createFoodTownNpcInteractionId = (npcId: string) => `npc:${npcId}`;

export const createFoodTownNpcCollider = (
  npc: FoodTownNpcDefinition,
  position: FoodTownPoint,
): FoodTownCollider => {
  const [width, depth] = npc.colliderSize;
  return {
    id: `npc-collider:${npc.id}`,
    minX: position.x - width / 2,
    maxX: position.x + width / 2,
    minZ: position.z - depth / 2,
    maxZ: position.z + depth / 2,
  };
};

export const createFoodTownNpcInteractionTarget = (
  npc: FoodTownNpcDefinition,
  position: FoodTownPoint,
): FoodTownInteractionTarget => ({
  id: createFoodTownNpcInteractionId(npc.id),
  interactionRadius: npc.interactionRadius,
  position,
});

export const createFoodTownNpcRuntimeState = (npc: FoodTownNpcDefinition): FoodTownNpcRuntimeState => {
  const position = { x: npc.position[0], z: npc.position[2] };
  return {
    collider: createFoodTownNpcCollider(npc, position),
    interactionTarget: createFoodTownNpcInteractionTarget(npc, position),
    position,
    previousSafePosition: { ...position },
    resumeDelayRemaining: 0,
    waitTimeRemaining: npc.walk?.initialWait ?? 0,
    waypointIndex: 0,
  };
};

export const syncFoodTownNpcRuntimeState = (
  npc: FoodTownNpcDefinition,
  runtime: FoodTownNpcRuntimeState,
  position: FoodTownPoint,
) => {
  runtime.position.x = position.x;
  runtime.position.z = position.z;
  runtime.interactionTarget.position.x = position.x;
  runtime.interactionTarget.position.z = position.z;

  const collider = createFoodTownNpcCollider(npc, position);
  runtime.collider.minX = collider.minX;
  runtime.collider.maxX = collider.maxX;
  runtime.collider.minZ = collider.minZ;
  runtime.collider.maxZ = collider.maxZ;
};

const getNpcCollisionRadius = (npc: FoodTownNpcDefinition) =>
  Math.max(npc.colliderSize[0], npc.colliderSize[1]) / 2;

export const isFoodTownNpcOverlappingPlayer = ({
  npc,
  playerPosition,
  position,
  playerRadius,
}: {
  npc: FoodTownNpcDefinition;
  playerPosition: FoodTownPoint;
  position: FoodTownPoint;
  playerRadius: number;
}) => {
  const minDistance = getNpcCollisionRadius(npc) + playerRadius + 0.08;
  return Math.hypot(position.x - playerPosition.x, position.z - playerPosition.z) < minDistance;
};

export const resolveNpcPlayerOverlap = ({
  npc,
  playerPosition,
  position,
  runtime,
  playerRadius = 0.42,
}: {
  npc: FoodTownNpcDefinition;
  playerPosition: FoodTownPoint;
  position: FoodTownPoint;
  runtime: FoodTownNpcRuntimeState;
  playerRadius?: number;
}): FoodTownPoint => {
  if (!isFoodTownNpcOverlappingPlayer({ npc, playerPosition, position, playerRadius })) {
    runtime.previousSafePosition = { ...position };
    return position;
  }

  const safePosition = runtime.previousSafePosition;
  if (!isFoodTownNpcOverlappingPlayer({ npc, playerPosition, position: safePosition, playerRadius })) {
    runtime.resumeDelayRemaining = Math.max(runtime.resumeDelayRemaining, 0.55);
    return { ...safePosition };
  }

  const distanceX = position.x - playerPosition.x;
  const distanceZ = position.z - playerPosition.z;
  const distance = Math.hypot(distanceX, distanceZ) || 1;
  const minDistance = getNpcCollisionRadius(npc) + playerRadius + 0.16;
  runtime.resumeDelayRemaining = Math.max(runtime.resumeDelayRemaining, 0.55);
  return {
    x: playerPosition.x + (distanceX / distance) * minDistance,
    z: playerPosition.z + (distanceZ / distance) * minDistance,
  };
};

export const moveFoodTownNpcTowardWaypoint = ({
  delta,
  npc,
  playerPosition,
  position,
  runtime,
}: {
  delta: number;
  npc: FoodTownNpcDefinition;
  playerPosition: FoodTownPoint;
  position: FoodTownPoint;
  runtime: FoodTownNpcRuntimeState;
}): FoodTownPoint => {
  if (!npc.walk || npc.walk.waypoints.length <= 1) return position;

  const current = resolveNpcPlayerOverlap({ npc, playerPosition, position, runtime });
  if (current !== position) return current;

  if (runtime.resumeDelayRemaining > 0) {
    runtime.resumeDelayRemaining = Math.max(0, runtime.resumeDelayRemaining - delta);
    return position;
  }

  if (runtime.waitTimeRemaining > 0) {
    runtime.waitTimeRemaining = Math.max(0, runtime.waitTimeRemaining - delta);
    return position;
  }

  const nextWaypointIndex = (runtime.waypointIndex + 1) % npc.walk.waypoints.length;
  const [targetX, targetZ] = npc.walk.waypoints[nextWaypointIndex];
  const distanceX = targetX - position.x;
  const distanceZ = targetZ - position.z;
  const distance = Math.hypot(distanceX, distanceZ);

  if (distance <= 0.025) {
    runtime.waypointIndex = nextWaypointIndex;
    runtime.waitTimeRemaining = npc.walk.waitDuration;
    return { x: targetX, z: targetZ };
  }

  const step = Math.min(distance, npc.walk.moveSpeed * delta);
  const next = {
    x: position.x + (distanceX / distance) * step,
    z: position.z + (distanceZ / distance) * step,
  };

  if (isFoodTownNpcOverlappingPlayer({ npc, playerPosition, position: next, playerRadius: 0.42 })) {
    runtime.resumeDelayRemaining = Math.max(runtime.resumeDelayRemaining, 0.45);
    return position;
  }

  runtime.previousSafePosition = { ...next };
  return next;
};

export const isFoodTownNpcSelectedInteraction = (targetId: string | null, npcId: string) =>
  targetId === createFoodTownNpcInteractionId(npcId);
