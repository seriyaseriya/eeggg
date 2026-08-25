export type BattleBackgroundId =
  | "area-1-grassland"
  | "river-road"
  | "sakura-road"
  | "sakura-town"
  | "sakura-castle";

export type BattleBackgroundDefinition = {
  id: BattleBackgroundId;
  imagePath: string;
  fallbackImagePath: string;
  position: string;
  label: string;
};

export const BATTLE_BACKGROUND_DEFINITIONS = [
  {
    id: "area-1-grassland",
    imagePath: "/images/battle/grassland.png",
    fallbackImagePath: "/images/exploration/backgrounds/area-1-sunny-grassland.png",
    position: "center",
    label: "平原",
  },
  {
    id: "river-road",
    imagePath: "/images/exploration/backgrounds/road_to_sakura_town.png",
    fallbackImagePath: "/images/exploration/backgrounds/area-1-sunny-grassland.png",
    position: "center",
    label: "川沿い",
  },
  {
    id: "sakura-road",
    imagePath: "/images/sakura-road/backgrounds/sakura-road-street.png",
    fallbackImagePath: "/images/exploration/backgrounds/road_to_sakura_town.png",
    position: "center",
    label: "サクラ並木",
  },
  {
    id: "sakura-town",
    imagePath: "/images/maps/sakura-town/sakura-shopping-street/background.png",
    fallbackImagePath: "/images/world/recipe-map/sakura-town.png",
    position: "center",
    label: "サクラの町",
  },
  {
    id: "sakura-castle",
    imagePath: "/images/maps/sakura-town/sakura-castle/background.png",
    fallbackImagePath: "/images/maps/sakura-town/sakura-castle-town/background.png",
    position: "center",
    label: "サクラ城周辺",
  },
] as const satisfies readonly BattleBackgroundDefinition[];

export const BATTLE_BACKGROUND_DEFINITION = BATTLE_BACKGROUND_DEFINITIONS[0];

export const getBattleBackgroundDefinition = (id: BattleBackgroundId): BattleBackgroundDefinition => {
  const definition = BATTLE_BACKGROUND_DEFINITIONS.find((candidate) => candidate.id === id);
  if (!definition) throw new RangeError(`BattleBackgroundDefinition not found: ${id}.`);
  return definition;
};
