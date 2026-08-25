import sakuraEntrance2DMapData from "@/features/sakura-stage/data/maps/sakura-entrance.json";
import sakuraConveyorSushiShop2DMapData from "@/features/sakura-stage/data/maps/sakura-conveyor-sushi-shop.json";
import sakuraMayorHouse2DMapData from "@/features/sakura-stage/data/maps/sakura-mayor-house.json";
import sakuraResidentialArea2DMapData from "@/features/sakura-stage/data/maps/sakura-residential-area.json";
import sakuraBambooGrove2DMapData from "@/features/sakura-stage/data/maps/sakura-bamboo-grove.json";
import sakuraCastle2DMapData from "@/features/sakura-stage/data/maps/sakura-castle.json";
import sakuraCastleTown2DMapData from "@/features/sakura-stage/data/maps/sakura-castle-town.json";
import sakuraSacredTreePlaza2DMapData from "@/features/sakura-stage/data/maps/sakura-sacred-tree-plaza.json";
import sakuraShoppingStreet2DMapData from "@/features/sakura-stage/data/maps/sakura-shopping-street.json";
import sakuraShrine2DMapData from "@/features/sakura-stage/data/maps/sakura-shrine.json";
import { parseStage2DMapDefinition } from "@/features/stage-2d/logic/stage2DMapDataValidation";
import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export const SAKURA_ENTRANCE_2D_MAP_ID = "sakura-entrance";
export const SAKURA_CONVEYOR_SUSHI_SHOP_2D_MAP_ID = "sakura-conveyor-sushi-shop";
export const SAKURA_MAYOR_HOUSE_2D_MAP_ID = "sakura-mayor-house";
export const SAKURA_RESIDENTIAL_AREA_2D_MAP_ID = "sakura-residential-area";
export const SAKURA_BAMBOO_GROVE_2D_MAP_ID = "sakura-bamboo-grove";
export const SAKURA_CASTLE_2D_MAP_ID = "sakura-castle";
export const SAKURA_CASTLE_TOWN_2D_MAP_ID = "sakura-castle-town";
export const SAKURA_SACRED_TREE_PLAZA_2D_MAP_ID = "sakura-sacred-tree-plaza";
export const SAKURA_SHOPPING_STREET_2D_MAP_ID = "sakura-shopping-street";
export const SAKURA_SHRINE_2D_MAP_ID = "sakura-shrine";

export const SAKURA_ENTRANCE_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraEntrance2DMapData);
export const SAKURA_CONVEYOR_SUSHI_SHOP_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraConveyorSushiShop2DMapData);
export const SAKURA_MAYOR_HOUSE_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraMayorHouse2DMapData);
export const SAKURA_RESIDENTIAL_AREA_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraResidentialArea2DMapData);
export const SAKURA_BAMBOO_GROVE_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraBambooGrove2DMapData);
export const SAKURA_CASTLE_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraCastle2DMapData);
export const SAKURA_CASTLE_TOWN_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraCastleTown2DMapData);
export const SAKURA_SACRED_TREE_PLAZA_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraSacredTreePlaza2DMapData);
export const SAKURA_SHOPPING_STREET_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraShoppingStreet2DMapData);
export const SAKURA_SHRINE_2D_MAP_DEFINITION = parseStage2DMapDefinition(sakuraShrine2DMapData);

export const SAKURA_STAGE_2D_MAP_DEFINITIONS = [
  SAKURA_ENTRANCE_2D_MAP_DEFINITION,
  SAKURA_RESIDENTIAL_AREA_2D_MAP_DEFINITION,
  SAKURA_MAYOR_HOUSE_2D_MAP_DEFINITION,
  SAKURA_CONVEYOR_SUSHI_SHOP_2D_MAP_DEFINITION,
  SAKURA_SACRED_TREE_PLAZA_2D_MAP_DEFINITION,
  SAKURA_SHOPPING_STREET_2D_MAP_DEFINITION,
  SAKURA_SHRINE_2D_MAP_DEFINITION,
  SAKURA_BAMBOO_GROVE_2D_MAP_DEFINITION,
  SAKURA_CASTLE_TOWN_2D_MAP_DEFINITION,
  SAKURA_CASTLE_2D_MAP_DEFINITION,
] as const;

export const getSakuraStage2DMapDefinition = (mapId: string): Stage2DMapDefinition | null =>
  SAKURA_STAGE_2D_MAP_DEFINITIONS.find((definition) => definition.mapId === mapId) ?? null;

export const isSakuraStage2DMapId = (mapId: string) => getSakuraStage2DMapDefinition(mapId) !== null;

export const getSakuraStage2DSpawnPosition = (
  mapId: string,
  spawnId?: string,
): readonly [number, number, number] | undefined => {
  const definition = getSakuraStage2DMapDefinition(mapId);
  if (!definition) return undefined;
  const spawn = definition.spawnPoints?.find((candidate) => candidate.id === spawnId);
  if (!spawn) return undefined;
  return [spawn.position.x, 0, spawn.position.y];
};

export const getSakuraStage2DDefaultSpawnPosition = (mapId: string): readonly [number, number, number] | undefined => {
  const definition = getSakuraStage2DMapDefinition(mapId);
  if (!definition) return undefined;
  return [definition.playerSpawn.x, 0, definition.playerSpawn.y];
};

export const isSakuraStage2DPlayerPosition = (
  mapId: string,
  position: readonly [number, number, number] | undefined,
): position is readonly [number, number, number] => {
  const definition = getSakuraStage2DMapDefinition(mapId);
  if (!definition || !position || position.length !== 3 || !position.every((coordinate) => Number.isFinite(coordinate))) {
    return false;
  }
  const [x, , y] = position;
  const radius = definition.playerRadius;
  return (
    x >= radius &&
    x <= definition.background.width - radius &&
    y >= radius &&
    y <= definition.background.height - radius
  );
};

export const resolveSakuraStage2DPlayerPosition = ({
  mapId,
  position,
  spawnId,
}: {
  mapId: string;
  position?: readonly [number, number, number];
  spawnId?: string;
}): readonly [number, number, number] | undefined => {
  if (isSakuraStage2DPlayerPosition(mapId, position)) return position;
  return getSakuraStage2DSpawnPosition(mapId, spawnId) ?? getSakuraStage2DDefaultSpawnPosition(mapId);
};

export const getSakuraEntrance2DSpawnPosition = (
  spawnId?: string,
): readonly [number, number, number] | undefined => getSakuraStage2DSpawnPosition(SAKURA_ENTRANCE_2D_MAP_ID, spawnId);

export const getSakuraEntrance2DDefaultSpawnPosition = (): readonly [number, number, number] => [
  SAKURA_ENTRANCE_2D_MAP_DEFINITION.playerSpawn.x,
  0,
  SAKURA_ENTRANCE_2D_MAP_DEFINITION.playerSpawn.y,
];

export const isSakuraEntrance2DPlayerPosition = (
  position: readonly [number, number, number] | undefined,
): position is readonly [number, number, number] => isSakuraStage2DPlayerPosition(SAKURA_ENTRANCE_2D_MAP_ID, position);

export const resolveSakuraEntrance2DPlayerPosition = ({
  position,
  spawnId,
}: {
  position?: readonly [number, number, number];
  spawnId?: string;
}): readonly [number, number, number] =>
  resolveSakuraStage2DPlayerPosition({ mapId: SAKURA_ENTRANCE_2D_MAP_ID, position, spawnId }) ??
  getSakuraEntrance2DDefaultSpawnPosition();
