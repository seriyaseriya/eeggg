export const FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS = [
  { mapId: "hero_home", displayName: "主人公の家", fileName: "hero_home.json" },
  { mapId: "mayor_house", displayName: "町長の家", fileName: "mayor_house.json" },
  { mapId: "bakery", displayName: "パン屋", fileName: "bakery.json" },
  { mapId: "researcher", displayName: "料理研究家の家", fileName: "researcher.json" },
  { mapId: "inn", displayName: "宿屋", fileName: "inn.json" },
] as const;

export type FoodTownInterior2DMapId = (typeof FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS)[number]["mapId"];

export const FOOD_TOWN_INTERIOR_2D_MAP_IDS = FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS.map((option) => option.mapId);
