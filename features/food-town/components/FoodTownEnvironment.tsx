"use client";

import { FOOD_TOWN_COLLIDERS, FOOD_TOWN_OUTER_RADIUS } from "@/features/food-town/logic/foodTownMovement";
import { WorldIllustrationObject } from "@/features/world/components/WorldIllustrationObject";

export type FoodTownIllustrationDefinition = {
  id: string;
  texturePath: string;
  position: readonly [number, number, number];
  rotationY: number;
  width: number;
  height: number;
  renderOrder?: number;
};

export type FoodTownSceneryDefinition = {
  id: string;
  texturePath: string;
  position: readonly [number, number, number];
  rotationY: number;
  width: number;
  height: number;
  renderOrder?: number;
  colliderId?: string;
};

export const FOOD_TOWN_ILLUSTRATION_DEFINITIONS = [
  {
    id: "mayor-house",
    texturePath: "/images/world/food-town/mayor-house.png",
    position: [0, 3.4, -7.15],
    rotationY: 0,
    width: 9,
    height: 6.8,
    renderOrder: 1,
  },
  {
    id: "hero-home",
    texturePath: "/images/world/food-town/player-house.png",
    position: [-7.85, 3, 7.6],
    rotationY: 0,
    width: 6,
    height: 6,
    renderOrder: 1,
  },
  {
    id: "inn",
    texturePath: "/images/world/food-town/inn.png",
    position: [8.05, 3.1, 7.45],
    rotationY: 0,
    width: 6.2,
    height: 6.2,
    renderOrder: 1,
  },
  {
    id: "bakery",
    texturePath: "/images/world/food-town/bakery.png",
    position: [-7.95, 2.6, -2.35],
    rotationY: 0,
    width: 5.2,
    height: 5.2,
    renderOrder: 1,
  },
  {
    id: "researcher",
    texturePath: "/images/world/food-town/researcher-house.png",
    position: [8.15, 2.6, -2.65],
    rotationY: 0,
    width: 5.2,
    height: 5.2,
    renderOrder: 1,
  },
  {
    id: "miracle-pot",
    texturePath: "/images/world/food-town/miracle-pot.png",
    position: [0, 2.1, 0],
    rotationY: 0,
    width: 4.2,
    height: 4.2,
    renderOrder: 2,
  },
] as const satisfies readonly FoodTownIllustrationDefinition[];

export const FOOD_TOWN_SCENERY_DEFINITIONS: readonly FoodTownSceneryDefinition[] = [];

export const FoodTownEnvironment = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[FOOD_TOWN_OUTER_RADIUS + 0.5, 96]} />
      <meshStandardMaterial color="#e4bd72" roughness={0.9} />
    </mesh>

    <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[FOOD_TOWN_OUTER_RADIUS - 0.15, FOOD_TOWN_OUTER_RADIUS + 0.15, 96]} />
      <meshStandardMaterial color="#6b4424" roughness={0.95} />
    </mesh>

    {FOOD_TOWN_ILLUSTRATION_DEFINITIONS.map((illustration) => (
      <WorldIllustrationObject
        key={illustration.id}
        height={illustration.height}
        position={illustration.position}
        renderOrder={illustration.renderOrder}
        rotationY={illustration.rotationY}
        texturePath={illustration.texturePath}
        width={illustration.width}
      />
    ))}

    {FOOD_TOWN_SCENERY_DEFINITIONS.map((scenery) => (
      <WorldIllustrationObject
        key={scenery.id}
        height={scenery.height}
        position={scenery.position}
        renderOrder={scenery.renderOrder}
        rotationY={scenery.rotationY}
        texturePath={scenery.texturePath}
        width={scenery.width}
      />
    ))}

    {FOOD_TOWN_COLLIDERS.map((collider) => (
      <mesh
        key={collider.id}
        position={[
          (collider.minX + collider.maxX) / 2,
          0.025,
          (collider.minZ + collider.maxZ) / 2,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[collider.maxX - collider.minX, collider.maxZ - collider.minZ]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0} />
      </mesh>
    ))}
  </group>
);
