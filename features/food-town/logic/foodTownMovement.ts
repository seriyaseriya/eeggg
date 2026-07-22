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

export type FoodTownInteractionTarget = {
  id: string;
  position: FoodTownPoint;
  interactionRadius: number;
};

export const FOOD_TOWN_OUTER_RADIUS = 12;
export const FOOD_TOWN_PLAYER_RADIUS = 0.42;

export const FOOD_TOWN_COLLIDERS: readonly FoodTownCollider[] = [
  { id: "mayor-house", minX: -3.2, maxX: 3.2, minZ: -10.4, maxZ: -7.2 },
  { id: "hero-home", minX: -10.35, maxX: -5.35, minZ: 5.8, maxZ: 9.4 },
  { id: "inn", minX: 5.45, maxX: 10.65, minZ: 5.6, maxZ: 9.3 },
  { id: "bakery", minX: -10.25, maxX: -5.65, minZ: -3.9, maxZ: -0.8 },
  { id: "researcher", minX: 5.85, maxX: 10.45, minZ: -4.2, maxZ: -1.1 },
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
    const distance = Math.hypot(point.x - target.position.x, point.z - target.position.z);
    if (distance <= target.interactionRadius && distance < nearestDistance) {
      nearestTarget = target;
      nearestDistance = distance;
    }
  }

  return nearestTarget;
};
