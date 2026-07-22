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

export type WorldInteractionTarget = {
  id: string;
  position: WorldPoint;
  interactionRadius: number;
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
  outerRadius,
  playerRadius,
  point,
}: {
  point: WorldPoint;
  colliders: readonly WorldCollider[];
  outerRadius: number;
  playerRadius: number;
}): boolean => {
  if (Math.hypot(point.x, point.z) > outerRadius - playerRadius) return false;
  return !colliders.some((collider) => isWorldPointInsideCollider(point, collider, playerRadius));
};

export const resolveWorldMovement = ({
  colliders,
  current,
  next,
  outerRadius,
  playerRadius,
}: {
  current: WorldPoint;
  next: WorldPoint;
  colliders: readonly WorldCollider[];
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
      canOccupyWorldPoint({ point: candidate, colliders, outerRadius, playerRadius }),
    ) ?? current
  );
};

export const getNearestWorldInteractionTarget = (
  point: WorldPoint,
  targets: readonly WorldInteractionTarget[],
): WorldInteractionTarget | null => {
  let nearestTarget: WorldInteractionTarget | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    const distance = Math.hypot(point.x - target.position.x, point.z - target.position.z);
    if (distance <= target.interactionRadius && distance < nearestDistance) {
      nearestTarget = target;
      nearestDistance = distance;
    }
  }

  return nearestTarget;
};
