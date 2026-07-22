import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import type { WorldCollider, WorldInteractionTarget } from "@/features/world/logic/worldMovement";

export type RecipeMapLandmarkId = "food-town" | "sakura-road";

export type RecipeMapLandmarkDefinition = WorldInteractionTarget & {
  id: RecipeMapLandmarkId;
  name: string;
  description: string;
  confirmMessage: string;
  destinationId: WorldDestinationId;
  texturePath: string;
  width: number;
  height: number;
  rotationY: number;
  renderOrder?: number;
};

export type RecipeMapRoadDefinition = {
  id: string;
  position: readonly [number, number, number];
  width: number;
  length: number;
  color: string;
  roughness: number;
};

export type RecipeMapDefinition = {
  playerSpawn: readonly [number, number, number];
  playerRadius: number;
  outerRadius: number;
  ground: {
    width: number;
    height: number;
    color: string;
    roughness: number;
  };
  camera: {
    position: readonly [number, number, number];
    fov: number;
    near: number;
    far: number;
    followHeight: number;
    trailingZ: number;
  };
  sky: {
    color: string;
    fogNear: number;
    fogFar: number;
  };
  lighting: {
    ambientIntensity: number;
    directionalPosition: readonly [number, number, number];
    directionalIntensity: number;
  };
  roads: readonly RecipeMapRoadDefinition[];
  landmarks: readonly RecipeMapLandmarkDefinition[];
  colliders: readonly WorldCollider[];
};

export const RECIPE_MAP_DEFINITION: RecipeMapDefinition = {
  playerSpawn: [0, 0, 0],
  playerRadius: 0.42,
  outerRadius: 24,
  ground: {
    width: 34,
    height: 44,
    color: "#d9c37f",
    roughness: 0.92,
  },
  camera: {
    position: [0, 8.4, 12.5],
    fov: 44,
    near: 0.1,
    far: 90,
    followHeight: 8.4,
    trailingZ: 9.4,
  },
  sky: {
    color: "#8cb9d4",
    fogNear: 24,
    fogFar: 50,
  },
  lighting: {
    ambientIntensity: 0.74,
    directionalPosition: [5, 9, 6],
    directionalIntensity: 1.2,
  },
  roads: [
    {
      id: "main-road-base",
      position: [0, 0.012, 0],
      width: 3.4,
      length: 20.5,
      color: "#a56a3d",
      roughness: 0.96,
    },
    {
      id: "main-road-highlight",
      position: [0, 0.018, 0],
      width: 2.35,
      length: 20.7,
      color: "#c18a56",
      roughness: 0.95,
    },
  ],
  landmarks: [
    {
      id: "sakura-road",
      name: "サクラ街道",
      description: "サクラの町へ続く、花びら舞う街道の入口です。",
      confirmMessage: "サクラ街道へ行きますか？",
      destinationId: "sakura-road",
      texturePath: "/images/world/recipe-map/sakura-town.png",
      position: { x: 0, z: -7.6 },
      interactionRadius: 2.8,
      width: 5.4,
      height: 5.4,
      rotationY: 0,
      renderOrder: 1,
    },
    {
      id: "food-town",
      name: "フードタウン",
      description: "旅のはじまりになる、料理たちの町です。",
      confirmMessage: "フードタウンへ戻りますか？",
      destinationId: "food-town",
      texturePath: "/images/world/recipe-map/food-town.png",
      position: { x: 0, z: 8.5 },
      interactionRadius: 2.4,
      width: 4.6,
      height: 4.6,
      rotationY: 0,
      renderOrder: 1,
    },
  ],
  colliders: [
    { id: "food-town", minX: -2.3, maxX: 2.3, minZ: 8.8, maxZ: 11.2 },
    { id: "sakura-road", minX: -2.6, maxX: 2.6, minZ: -10.1, maxZ: -7.1 },
  ],
} as const;

export const RECIPE_MAP_LANDMARKS = RECIPE_MAP_DEFINITION.landmarks;
export const RECIPE_MAP_COLLIDERS = RECIPE_MAP_DEFINITION.colliders;
