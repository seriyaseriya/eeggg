import bakery2DMapData from "@/features/food-town/data/maps/bakery.json";
import heroHome2DMapData from "@/features/food-town/data/maps/hero_home.json";
import inn2DMapData from "@/features/food-town/data/maps/inn.json";
import mayorHouse2DMapData from "@/features/food-town/data/maps/mayor_house.json";
import researcher2DMapData from "@/features/food-town/data/maps/researcher.json";
import type { FoodTownInteriorId } from "@/features/food-town/logic/foodTownInteriorDefinitions";
import { parseStage2DMapDefinition } from "@/features/stage-2d/logic/stage2DMapDataValidation";
import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export type FoodTownInterior2DMapSummary = {
  mapId: FoodTownInteriorId;
  sourceInteriorId: FoodTownInteriorId;
  npcIds: readonly string[];
  exitIds: readonly string[];
  spawnIds: readonly string[];
};

export const FOOD_TOWN_HERO_HOME_2D_MAP_ID = "hero_home";
export const FOOD_TOWN_MAYOR_HOUSE_2D_MAP_ID = "mayor_house";
export const FOOD_TOWN_BAKERY_2D_MAP_ID = "bakery";
export const FOOD_TOWN_RESEARCHER_2D_MAP_ID = "researcher";
export const FOOD_TOWN_INN_2D_MAP_ID = "inn";

export const FOOD_TOWN_HERO_HOME_2D_MAP_DEFINITION = parseStage2DMapDefinition(heroHome2DMapData);
export const FOOD_TOWN_MAYOR_HOUSE_2D_MAP_DEFINITION = parseStage2DMapDefinition(mayorHouse2DMapData);
export const FOOD_TOWN_BAKERY_2D_MAP_DEFINITION = parseStage2DMapDefinition(bakery2DMapData);
export const FOOD_TOWN_RESEARCHER_2D_MAP_DEFINITION = parseStage2DMapDefinition(researcher2DMapData);
export const FOOD_TOWN_INN_2D_MAP_DEFINITION = parseStage2DMapDefinition(inn2DMapData);

export const FOOD_TOWN_INTERIOR_2D_MAP_DEFINITIONS = [
  FOOD_TOWN_HERO_HOME_2D_MAP_DEFINITION,
  FOOD_TOWN_MAYOR_HOUSE_2D_MAP_DEFINITION,
  FOOD_TOWN_BAKERY_2D_MAP_DEFINITION,
  FOOD_TOWN_RESEARCHER_2D_MAP_DEFINITION,
  FOOD_TOWN_INN_2D_MAP_DEFINITION,
] as const satisfies readonly Stage2DMapDefinition[];

export const getFoodTownInterior2DMapDefinition = (mapId: FoodTownInteriorId): Stage2DMapDefinition => {
  const definition = FOOD_TOWN_INTERIOR_2D_MAP_DEFINITIONS.find((candidate) => candidate.mapId === mapId);
  if (!definition) throw new RangeError(`FoodTownInterior2DMapDefinition not found: ${mapId}.`);
  return definition;
};

export const getFoodTownInterior2DSpawnPosition = (
  mapId: FoodTownInteriorId,
  spawnId?: string,
): readonly [number, number, number] | undefined => {
  const definition = getFoodTownInterior2DMapDefinition(mapId);
  const spawn = definition.spawnPoints?.find((candidate) => candidate.id === spawnId);
  if (!spawn) return undefined;
  return [spawn.position.x, 0, spawn.position.y];
};

export const FOOD_TOWN_INTERIOR_2D_MIGRATION_SUMMARY: readonly FoodTownInterior2DMapSummary[] =
  FOOD_TOWN_INTERIOR_2D_MAP_DEFINITIONS.map((definition) => ({
    mapId: definition.mapId as FoodTownInteriorId,
    sourceInteriorId: definition.mapId as FoodTownInteriorId,
    npcIds: (definition.npcs ?? []).map((npc) => npc.id),
    exitIds: (definition.exits ?? []).map((exit) => exit.id),
    spawnIds: (definition.spawnPoints ?? []).map((spawn) => spawn.id),
  }));
