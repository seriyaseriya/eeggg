import type { DialogueCharacterId } from "@/features/dialogue/logic/dialogueTypes";
import type { FoodId } from "@/features/food/types";
import type { FoodTownCollider, FoodTownInteractionTarget } from "@/features/food-town/logic/foodTownMovement";
import { foodId } from "@/features/game/types/ids";

export type FoodTownInteriorId = "hero_home" | "mayor_house" | "bakery" | "researcher" | "inn";

export type FoodTownInteriorNpcDefinition = {
  id: string;
  name: string;
  characterId: DialogueCharacterId;
  foodId: FoodId;
  position: readonly [number, number, number];
  visualScale: number;
  visualOffsetY: number;
  colliderSize: readonly [number, number];
  interactionRadius: number;
};

export type FoodTownInteriorDefinition = {
  id: FoodTownInteriorId;
  displayName: string;
  floorColor: string;
  wallColor: string;
  accentColor: string;
  playerSpawn: readonly [number, number, number];
  npc: FoodTownInteriorNpcDefinition;
  exit: FoodTownInteractionTarget & { label: string };
  colliders: readonly FoodTownCollider[];
};

const createRoomColliders = (): readonly FoodTownCollider[] => [
  { id: "interior-left-wall", minX: -4.4, maxX: -3.55, minZ: -3.2, maxZ: 3.45 },
  { id: "interior-right-wall", minX: 3.55, maxX: 4.4, minZ: -3.2, maxZ: 3.45 },
  { id: "interior-back-wall", minX: -4.4, maxX: 4.4, minZ: -3.2, maxZ: -2.45 },
  { id: "interior-front-wall-left", minX: -4.4, maxX: -0.82, minZ: 2.85, maxZ: 3.55 },
  { id: "interior-front-wall-right", minX: 0.82, maxX: 4.4, minZ: 2.85, maxZ: 3.55 },
];

export const FOOD_TOWN_INTERIOR_DEFINITIONS = [
  {
    id: "hero_home",
    displayName: "主人公の家",
    floorColor: "#d9ae74",
    wallColor: "#8d5936",
    accentColor: "#c56b44",
    playerSpawn: [0, 0, 1.72],
    npc: {
      id: "clock-madam",
      name: "お母さん",
      characterId: "clock-madam",
      foodId: foodId("food_croque_madame"),
      position: [-1.38, 0, -1.28],
      visualScale: 2.52,
      visualOffsetY: -0.08,
      colliderSize: [0.5, 0.36],
      interactionRadius: 1.25,
    },
    exit: {
      id: "interior-exit",
      label: "外へ出る",
      position: { x: 0, z: 2.35 },
      interactionRadius: 1.1,
    },
    colliders: createRoomColliders(),
  },
  {
    id: "mayor_house",
    displayName: "町長の家",
    floorColor: "#d2a15f",
    wallColor: "#775034",
    accentColor: "#d28d46",
    playerSpawn: [0, 0, 1.72],
    npc: {
      id: "simmered-flounder",
      name: "カレイの煮付け",
      characterId: "simmered-flounder",
      foodId: foodId("food_simmered_flounder"),
      position: [0, 0, -1.35],
      visualScale: 2.68,
      visualOffsetY: -0.1,
      colliderSize: [0.52, 0.38],
      interactionRadius: 1.25,
    },
    exit: {
      id: "interior-exit",
      label: "外へ出る",
      position: { x: 0, z: 2.35 },
      interactionRadius: 1.1,
    },
    colliders: createRoomColliders(),
  },
  {
    id: "bakery",
    displayName: "パン屋",
    floorColor: "#d9b26d",
    wallColor: "#8a5b35",
    accentColor: "#d5a14b",
    playerSpawn: [0, 0, 1.72],
    npc: {
      id: "toast",
      name: "トースト",
      characterId: "toast",
      foodId: foodId("food_toast"),
      position: [1.28, 0, -1.25],
      visualScale: 2.35,
      visualOffsetY: -0.08,
      colliderSize: [0.46, 0.34],
      interactionRadius: 1.25,
    },
    exit: {
      id: "interior-exit",
      label: "外へ出る",
      position: { x: 0, z: 2.35 },
      interactionRadius: 1.1,
    },
    colliders: createRoomColliders(),
  },
  {
    id: "researcher",
    displayName: "料理研究家の家",
    floorColor: "#d4b77a",
    wallColor: "#5d6f54",
    accentColor: "#5f9aa0",
    playerSpawn: [0, 0, 1.72],
    npc: {
      id: "food-town-cooking-researcher",
      name: "料理研究家",
      characterId: "matsutake-soup",
      foodId: foodId("food_matsutake_soup"),
      position: [0.92, 0, -1.3],
      visualScale: 2.44,
      visualOffsetY: -0.08,
      colliderSize: [0.48, 0.35],
      interactionRadius: 1.25,
    },
    exit: {
      id: "interior-exit",
      label: "外へ出る",
      position: { x: 0, z: 2.35 },
      interactionRadius: 1.1,
    },
    colliders: createRoomColliders(),
  },
  {
    id: "inn",
    displayName: "宿屋",
    floorColor: "#ccb98d",
    wallColor: "#665184",
    accentColor: "#8973bd",
    playerSpawn: [0, 0, 1.72],
    npc: {
      id: "food-town-innkeeper",
      name: "宿屋の受付",
      characterId: "pudding",
      foodId: foodId("food_pudding"),
      position: [-1.05, 0, -1.24],
      visualScale: 2.38,
      visualOffsetY: -0.08,
      colliderSize: [0.48, 0.35],
      interactionRadius: 1.25,
    },
    exit: {
      id: "interior-exit",
      label: "外へ出る",
      position: { x: 0, z: 2.35 },
      interactionRadius: 1.1,
    },
    colliders: createRoomColliders(),
  },
] as const satisfies readonly FoodTownInteriorDefinition[];

export const FOOD_TOWN_INTERIOR_IDS = FOOD_TOWN_INTERIOR_DEFINITIONS.map((definition) => definition.id);

export const isFoodTownInteriorId = (facilityId: string): facilityId is FoodTownInteriorId =>
  FOOD_TOWN_INTERIOR_IDS.includes(facilityId as FoodTownInteriorId);

export const getFoodTownInteriorDefinition = (id: FoodTownInteriorId) => {
  const definition = FOOD_TOWN_INTERIOR_DEFINITIONS.find((candidate) => candidate.id === id);
  if (!definition) throw new RangeError(`FoodTownInteriorDefinition not found: ${id}.`);
  return definition;
};
