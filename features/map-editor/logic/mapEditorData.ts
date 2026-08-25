import { foodCatalog } from "@/features/food/data/foods";
import { FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS } from "@/features/food-town/logic/foodTownInterior2DMapRegistry";
import { foodId } from "@/features/game/types/ids";
import type { MapEditorEnemyOption, MapEditorNpcOption } from "@/features/map-editor/logic/mapEditorTypes";
import { SAKURA_ENTRANCE_2D_MAP_DEFINITION } from "@/features/sakura-stage/logic/sakuraEntrance2DMapDefinition";
import { SAKURA_STAGE_2D_MAP_OPTIONS } from "@/features/sakura-stage/logic/sakuraStage2DMapRegistry";
import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export const MAP_EDITOR_MAP_OPTIONS = [
  ...SAKURA_STAGE_2D_MAP_OPTIONS,
  ...FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS,
] as const;

export const MAP_EDITOR_WORLD_DESTINATION_OPTIONS = [
  { mapId: "recipe-map", displayName: "RecipeMap", spawnPoints: [{ id: "sakura-town", label: "サクラの町ノード" }] },
  {
    mapId: "food-town-outdoor",
    displayName: "フードタウン屋外",
    spawnPoints: [
      { id: "from-hero_home", label: "主人公の家の前" },
      { id: "from-mayor_house", label: "町長の家の前" },
      { id: "from-bakery", label: "パン屋の前" },
      { id: "from-researcher", label: "料理研究家の家の前" },
      { id: "from-inn", label: "宿屋の前" },
    ],
  },
] as const;

export const MAP_EDITOR_NPC_OPTIONS: readonly MapEditorNpcOption[] = foodCatalog.map((food) => ({
  foodId: food.id,
  label: `${food.name} (${food.id})`,
}));

export const MAP_EDITOR_ENEMY_OPTIONS: readonly MapEditorEnemyOption[] = [
  { foodId: foodId("food_white_rice"), label: "White Rice", encounterId: "sakura-shopping-white-rice" },
  { foodId: foodId("food_udon"), label: "Udon", encounterId: "sakura-shopping-udon" },
  { foodId: foodId("food_vegetables"), label: "Vegetables", encounterId: "sakura-shopping-vegetables" },
];

export const MAP_EDITOR_INITIAL_MAP: Stage2DMapDefinition = SAKURA_ENTRANCE_2D_MAP_DEFINITION;
