import type { FoodTownStoryProgress } from "@/features/food-town/logic/foodTownStory";
import { FOOD_TOWN_STORY_EVENTS } from "@/features/food-town/logic/foodTownStory";
import { FOOD_TOWN_INTERIOR_2D_MAP_DEFINITIONS } from "@/features/food-town/logic/foodTownInterior2DMapDefinitions";
import type { StageDefinition, StageDialogueDefinition, StageMapDefinition, StageStoryEventDefinition } from "@/features/stage/logic/stageDefinition";

const emptyStageMap = (id: string): StageMapDefinition => ({
  id,
  displayName: id,
  playerSpawn: [0, 0, 0],
  playerRadius: 0.42,
  outerRadius: 12,
  ground: { size: [1, 1], color: "#000000" },
  roads: [],
  colliders: [],
  exits: [],
  illustrations: [],
  npcs: [],
  inspectPoints: [],
  enemies: [],
  chests: [],
  camera: {
    position: [0, 4.8, 5.8],
    fov: 42,
    near: 0.1,
    far: 90,
    followHeight: 4.8,
    trailingZ: 5.8,
  },
  sky: {
    color: "#23160d",
    fogNear: 22,
    fogFar: 48,
  },
  lighting: {
    ambientIntensity: 0.82,
    directionalPosition: [5, 9, 6],
    directionalIntensity: 1.15,
  },
});

const toStageDialogue = (eventId: keyof typeof FOOD_TOWN_STORY_EVENTS): StageDialogueDefinition => {
  const event = FOOD_TOWN_STORY_EVENTS[eventId];
  return {
    id: event.id,
    speakerName: event.speakerName,
    partnerCharacterId: event.partnerCharacterId,
    lines: event.lines,
  };
};

const createStoryEvent = (
  id: keyof typeof FOOD_TOWN_STORY_EVENTS,
  requiredProgress: FoodTownStoryProgress,
): StageStoryEventDefinition => ({
  id,
  requiredProgress,
  dialogueId: id,
});

export const FOOD_TOWN_INTERIOR_2D_STAGE_DEFINITION: StageDefinition = {
  id: "food-town-interiors",
  displayName: "フードタウン屋内",
  initialMapId: "hero_home",
  maps: FOOD_TOWN_INTERIOR_2D_MAP_DEFINITIONS.map((definition) => emptyStageMap(definition.mapId)),
  dialogues: (Object.keys(FOOD_TOWN_STORY_EVENTS) as (keyof typeof FOOD_TOWN_STORY_EVENTS)[]).map(toStageDialogue),
  storyEvents: [
    createStoryEvent("mother-intro", "talk-to-mother"),
    createStoryEvent("mayor-departure", "talk-to-mayor"),
  ],
};
