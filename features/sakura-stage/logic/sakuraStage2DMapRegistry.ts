export const SAKURA_STAGE_2D_MAP_OPTIONS = [
  { mapId: "sakura-entrance", displayName: "サクラの町・入口", fileName: "sakura-entrance.json" },
  { mapId: "sakura-residential-area", displayName: "サクラの町・住宅街", fileName: "sakura-residential-area.json" },
  { mapId: "sakura-mayor-house", displayName: "町長の家", fileName: "sakura-mayor-house.json" },
  { mapId: "sakura-conveyor-sushi-shop", displayName: "回転寿司の店", fileName: "sakura-conveyor-sushi-shop.json" },
  { mapId: "sakura-sacred-tree-plaza", displayName: "御神木の広場", fileName: "sakura-sacred-tree-plaza.json" },
  { mapId: "sakura-shopping-street", displayName: "サクラの町・商店街", fileName: "sakura-shopping-street.json" },
  { mapId: "sakura-shrine", displayName: "サクラ神社", fileName: "sakura-shrine.json" },
  { mapId: "sakura-bamboo-grove", displayName: "竹林", fileName: "sakura-bamboo-grove.json" },
  { mapId: "sakura-castle-town", displayName: "サクラ城前", fileName: "sakura-castle-town.json" },
  { mapId: "sakura-castle", displayName: "サクラ城", fileName: "sakura-castle.json" },
] as const;

export type SakuraStage2DMapId = (typeof SAKURA_STAGE_2D_MAP_OPTIONS)[number]["mapId"];

export const SAKURA_STAGE_2D_MAP_IDS = SAKURA_STAGE_2D_MAP_OPTIONS.map((option) => option.mapId);

export const getSakuraStage2DMapOption = (mapId: string) =>
  SAKURA_STAGE_2D_MAP_OPTIONS.find((option) => option.mapId === mapId) ?? null;
