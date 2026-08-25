export type FoodTownPoint = {
  x: number;
  z: number;
};

export type FoodTownCollider = {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type FoodTownInteractionBounds = Omit<FoodTownCollider, "id">;

export type FoodTownInteractionTarget = {
  id: string;
  position: FoodTownPoint;
  interactionRadius: number;
  interactionBounds?: FoodTownInteractionBounds;
};

export const FOOD_TOWN_OUTER_RADIUS = 12;
export const FOOD_TOWN_PLAYER_RADIUS = 0.42;
export const FOOD_TOWN_DEBUG_COLLIDERS = false;

export const FOOD_TOWN_COLLIDERS: readonly FoodTownCollider[] = [
  { id: "mayor-house-building", minX: -3.25, maxX: 3.25, minZ: -8.85, maxZ: -6.1 },
  { id: "hero-home-building", minX: -9.8, maxX: -4.9, minZ: 6.25, maxZ: 8.75 },
  { id: "inn-building", minX: 5.0, maxX: 10.2, minZ: 6.1, maxZ: 8.8 },
  { id: "bakery-building", minX: -10.2, maxX: -5.65, minZ: -3.5, maxZ: -1.25 },
  { id: "researcher-building", minX: 5.85, maxX: 10.45, minZ: -3.75, maxZ: -1.5 },
  { id: "miracle-pot", minX: -1.4, maxX: 1.4, minZ: -1.4, maxZ: 1.4 },
] as const;

export const normalizeFoodTownMovement = (movement: FoodTownPoint): FoodTownPoint => {
  const length = Math.hypot(movement.x, movement.z);
  if (length === 0) return { x: 0, z: 0 };

  return {
    x: movement.x / length,
    z: movement.z / length,
  };
};

export const isFoodTownPointInsideCollider = (
  point: FoodTownPoint,
  collider: FoodTownCollider,
  playerRadius = FOOD_TOWN_PLAYER_RADIUS,
): boolean =>
  point.x > collider.minX - playerRadius &&
  point.x < collider.maxX + playerRadius &&
  point.z > collider.minZ - playerRadius &&
  point.z < collider.maxZ + playerRadius;

export const canOccupyFoodTownPoint = (
  point: FoodTownPoint,
  colliders: readonly FoodTownCollider[] = FOOD_TOWN_COLLIDERS,
  outerRadius = FOOD_TOWN_OUTER_RADIUS,
): boolean => {
  if (Math.hypot(point.x, point.z) > outerRadius - FOOD_TOWN_PLAYER_RADIUS) return false;
  return !colliders.some((collider) => isFoodTownPointInsideCollider(point, collider));
};

export const resolveFoodTownMovement = ({
  current,
  next,
  colliders = FOOD_TOWN_COLLIDERS,
  outerRadius = FOOD_TOWN_OUTER_RADIUS,
}: {
  current: FoodTownPoint;
  next: FoodTownPoint;
  colliders?: readonly FoodTownCollider[];
  outerRadius?: number;
}): FoodTownPoint => {
  const candidates = [
    next,
    { x: next.x, z: current.z },
    { x: current.x, z: next.z },
    current,
  ];

  return candidates.find((candidate) => canOccupyFoodTownPoint(candidate, colliders, outerRadius)) ?? current;
};

export const getNearestFoodTownInteractionTarget = (
  point: FoodTownPoint,
  targets: readonly FoodTownInteractionTarget[],
): FoodTownInteractionTarget | null => {
  let nearestTarget: FoodTownInteractionTarget | null = null;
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
