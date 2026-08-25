"use client";

import type { MutableRefObject } from "react";
import type { Vector3 } from "three";
import { FOOD_TOWN_COLLIDERS, FOOD_TOWN_DEBUG_COLLIDERS } from "@/features/food-town/logic/foodTownMovement";
import { FoodTownDecorationObject } from "@/features/food-town/components/FoodTownDecorationObject";
import { FoodTownGround } from "@/features/food-town/components/FoodTownGround";
import { FoodTownNpcObject } from "@/features/food-town/components/FoodTownNpcObject";
import {
  FOOD_TOWN_DECORATION_DEFINITIONS,
  FOOD_TOWN_VISIBLE_NPC_DEFINITIONS,
  FOOD_TOWN_ROAD_DEFINITIONS,
} from "@/features/food-town/logic/foodTownEnvironmentDefinitions";
import type { FoodTownNpcRuntimeState } from "@/features/food-town/logic/foodTownNpcMovement";
import { WorldIllustrationObject } from "@/features/world/components/WorldIllustrationObject";

export type FoodTownIllustrationDefinition = {
  id: string;
  texturePath: string;
  position: readonly [number, number, number];
  rotationY: number;
  width: number;
  height: number;
  groundOffsetY?: number;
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
    groundOffsetY: -0.34,
    renderOrder: 1,
  },
  {
    id: "hero-home",
    texturePath: "/images/world/food-town/player-house.png",
    position: [-7.4, 3, 7.6],
    rotationY: 0,
    width: 6,
    height: 6,
    groundOffsetY: -0.26,
    renderOrder: 1,
  },
  {
    id: "inn",
    texturePath: "/images/world/food-town/inn.png",
    position: [7.6, 3.1, 7.45],
    rotationY: 0,
    width: 6.2,
    height: 6.2,
    groundOffsetY: -0.26,
    renderOrder: 1,
  },
  {
    id: "bakery",
    texturePath: "/images/world/food-town/bakery.png",
    position: [-7.95, 2.6, -2.35],
    rotationY: 0,
    width: 5.2,
    height: 5.2,
    groundOffsetY: -0.22,
    renderOrder: 1,
  },
  {
    id: "researcher",
    texturePath: "/images/world/food-town/researcher-house.png",
    position: [8.15, 2.6, -2.65],
    rotationY: 0,
    width: 5.2,
    height: 5.2,
    groundOffsetY: -0.22,
    renderOrder: 1,
  },
  {
    id: "miracle-pot",
    texturePath: "/images/world/food-town/miracle-pot.png",
    position: [0, 2.1, 0],
    rotationY: 0,
    width: 4.2,
    height: 4.2,
    groundOffsetY: -0.04,
    renderOrder: 2,
  },
] as const satisfies readonly FoodTownIllustrationDefinition[];

export const FOOD_TOWN_SCENERY_DEFINITIONS: readonly FoodTownSceneryDefinition[] = [];

export const FoodTownEnvironment = ({
  isInteractionLocked,
  npcRuntimes,
  playerPositionRef,
  selectedNpcId,
}: {
  isInteractionLocked: boolean;
  npcRuntimes: ReadonlyMap<string, FoodTownNpcRuntimeState>;
  playerPositionRef: MutableRefObject<Vector3>;
  selectedNpcId: string | null;
}) => (
  <group>
    <FoodTownGround />

    {FOOD_TOWN_ROAD_DEFINITIONS.map((road) =>
      road.kind === "circle" ? (
        <mesh key={road.id} position={road.position} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[road.radius, 64]} />
          <meshStandardMaterial color={road.color} roughness={0.96} />
        </mesh>
      ) : (
        <mesh key={road.id} position={road.position} rotation={[-Math.PI / 2, 0, road.rotationY ?? 0]}>
          <planeGeometry args={[road.width, road.length]} />
          <meshStandardMaterial color={road.color} roughness={0.96} />
        </mesh>
      ),
    )}

    {FOOD_TOWN_ILLUSTRATION_DEFINITIONS.map((illustration) => (
      <group key={illustration.id}>
        <mesh
          position={[illustration.position[0], 0.028, illustration.position[2] + 0.08]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={(illustration.renderOrder ?? 0) - 1}
          scale={[illustration.width * 0.36, Math.max(0.48, illustration.height * 0.08), 1]}
        >
          <circleGeometry args={[1, 36]} />
          <meshBasicMaterial color="#3b2414" depthWrite={false} opacity={0.16} transparent />
        </mesh>
        <WorldIllustrationObject
          height={illustration.height}
          position={[
            illustration.position[0],
            illustration.position[1] + (illustration.groundOffsetY ?? 0),
            illustration.position[2],
          ]}
          renderOrder={illustration.renderOrder}
          rotationY={illustration.rotationY}
          texturePath={illustration.texturePath}
          width={illustration.width}
        />
      </group>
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

    {FOOD_TOWN_DECORATION_DEFINITIONS.map((decoration) => (
      <FoodTownDecorationObject key={decoration.id} decoration={decoration} />
    ))}

    {FOOD_TOWN_VISIBLE_NPC_DEFINITIONS.map((npc) => {
      const runtime = npcRuntimes.get(npc.id);
      return runtime ? (
        <FoodTownNpcObject
          key={npc.id}
          isInteractionLocked={isInteractionLocked}
          isSelected={selectedNpcId === npc.id}
          npc={npc}
          playerPositionRef={playerPositionRef}
          runtime={runtime}
        />
      ) : null;
    })}

    {FOOD_TOWN_COLLIDERS.map((collider) => (
      <mesh
        key={collider.id}
        position={[
          (collider.minX + collider.maxX) / 2,
          0.025,
          (collider.minZ + collider.maxZ) / 2,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={FOOD_TOWN_DEBUG_COLLIDERS}
      >
        <planeGeometry args={[collider.maxX - collider.minX, collider.maxZ - collider.minZ]} />
        <meshBasicMaterial color="#ffffff" depthWrite={false} transparent opacity={0.18} />
      </mesh>
    ))}
  </group>
);
