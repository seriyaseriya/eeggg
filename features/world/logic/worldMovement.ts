export type WorldPoint = {
  x: number;
  z: number;
};

export type WorldCollider = {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type WorldInteractionBounds = Omit<WorldCollider, "id">;

export type WorldMovementBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type WorldInteractionTarget = {
  id: string;
  position: WorldPoint;
  interactionRadius: number;
  interactionBounds?: WorldInteractionBounds;
};

export const normalizeWorldMovement = (movement: WorldPoint): WorldPoint => {
  const length = Math.hypot(movement.x, movement.z);
  if (length === 0) return { x: 0, z: 0 };

  return {
    x: movement.x / length,
    z: movement.z / length,
  };
};

export const isWorldPointInsideCollider = (
  point: WorldPoint,
  collider: WorldCollider,
  playerRadius: number,
): boolean =>
  point.x > collider.minX - playerRadius &&
  point.x < collider.maxX + playerRadius &&
  point.z > collider.minZ - playerRadius &&
  point.z < collider.maxZ + playerRadius;

export const canOccupyWorldPoint = ({
  colliders,
  movementBounds,
  outerRadius,
  playerRadius,
  point,
}: {
  point: WorldPoint;
  colliders: readonly WorldCollider[];
  movementBounds?: WorldMovementBounds;
  outerRadius: number;
  playerRadius: number;
}): boolean => {
  if (movementBounds) {
    if (
      point.x < movementBounds.minX + playerRadius ||
      point.x > movementBounds.maxX - playerRadius ||
      point.z < movementBounds.minZ + playerRadius ||
      point.z > movementBounds.maxZ - playerRadius
    ) return false;
  }
  if (Math.hypot(point.x, point.z) > outerRadius - playerRadius) return false;
  return !colliders.some((collider) => isWorldPointInsideCollider(point, collider, playerRadius));
};

const isWithinWorldArea = (
  point: WorldPoint,
  outerRadius: number,
  playerRadius: number,
  movementBounds?: WorldMovementBounds,
) => {
  if (movementBounds) {
    return (
      point.x >= movementBounds.minX + playerRadius &&
      point.x <= movementBounds.maxX - playerRadius &&
      point.z >= movementBounds.minZ + playerRadius &&
      point.z <= movementBounds.maxZ - playerRadius
    );
  }
  return Math.hypot(point.x, point.z) <= outerRadius - playerRadius;
};

const getDistanceFromColliderCenter = (point: WorldPoint, collider: WorldCollider) =>
  Math.hypot(point.x - (collider.minX + collider.maxX) / 2, point.z - (collider.minZ + collider.maxZ) / 2);

const isMovingAwayFromCurrentOverlaps = ({
  candidate,
  colliders,
  current,
  movementBounds,
  outerRadius,
  playerRadius,
}: {
  candidate: WorldPoint;
  current: WorldPoint;
  colliders: readonly WorldCollider[];
  movementBounds?: WorldMovementBounds;
  outerRadius: number;
  playerRadius: number;
}) => {
  if (!isWithinWorldArea(candidate, outerRadius, playerRadius, movementBounds)) return false;

  const overlappingColliders = colliders.filter((collider) =>
    isWorldPointInsideCollider(current, collider, playerRadius),
  );
  if (overlappingColliders.length === 0) return false;

  return overlappingColliders.every((collider) => {
    const currentDistance = getDistanceFromColliderCenter(current, collider);
    const candidateDistance = getDistanceFromColliderCenter(candidate, collider);
    return candidateDistance > currentDistance + 0.001;
  });
};

export const resolveWorldMovement = ({
  colliders,
  current,
  movementBounds,
  next,
  outerRadius,
  playerRadius,
}: {
  current: WorldPoint;
  next: WorldPoint;
  colliders: readonly WorldCollider[];
  movementBounds?: WorldMovementBounds;
  outerRadius: number;
  playerRadius: number;
}): WorldPoint => {
  const candidates = [
    next,
    { x: next.x, z: current.z },
    { x: current.x, z: next.z },
    current,
  ];

  return (
    candidates.find((candidate) =>
      canOccupyWorldPoint({ point: candidate, colliders, movementBounds, outerRadius, playerRadius }),
    ) ??
    candidates.find((candidate) =>
      isMovingAwayFromCurrentOverlaps({ candidate, colliders, current, movementBounds, outerRadius, playerRadius }),
    ) ??
    current
  );
};

export const clampWorldPointToMovementBounds = (
  point: WorldPoint,
  movementBounds: WorldMovementBounds | undefined,
  playerRadius = 0,
): WorldPoint => {
  if (!movementBounds) return point;
  return {
    x: Math.min(movementBounds.maxX - playerRadius, Math.max(movementBounds.minX + playerRadius, point.x)),
    z: Math.min(movementBounds.maxZ - playerRadius, Math.max(movementBounds.minZ + playerRadius, point.z)),
  };
};

export const getNearestWorldInteractionTarget = (
  point: WorldPoint,
  targets: readonly WorldInteractionTarget[],
): WorldInteractionTarget | null => {
  let nearestTarget: WorldInteractionTarget | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    const distance = target.interactionBounds
      ? Math.hypot(
          Math.max(target.interactionBounds.minX - point.x, 0, point.x - target.interactionBounds.maxX),
          Math.max(target.interactionBounds.minZ - point.z, 0, point.z - target.interactionBounds.maxZ),
        )
      : Math.hypot(point.x - target.position.x, point.z - target.position.z);
    if (distance <= target.interactionRadius && distance < nearestDistance) {
      nearestTarget = target;
      nearestDistance = distance;
    }
  }

  return nearestTarget;
};
