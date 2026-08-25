import { DIALOGUE_PORTRAIT_DEFINITIONS } from "@/features/dialogue/data/dialoguePortraitDefinitions";
import type { DialogueCharacterId, DialogueDefinition } from "@/features/dialogue/logic/dialogueTypes";
import { FOOD_TOWN_DIALOGUES } from "@/features/food-town/logic/foodTownDialogues";
import { FOOD_TOWN_NPC_DEFINITIONS } from "@/features/food-town/logic/foodTownEnvironmentDefinitions";
import { FOOD_TOWN_INTERIOR_DEFINITIONS } from "@/features/food-town/logic/foodTownInteriorDefinitions";
import { FOOD_TOWN_STORY_EVENTS } from "@/features/food-town/logic/foodTownStory";

export type DialogueEditorEntry = {
  areaId: string;
  areaLabel: string;
  mapId: string;
  mapLabel: string;
  npcId: string;
  npcLabel: string;
  dialogueId: string;
  dialogueLabel: string;
  dialogue: DialogueDefinition & {
    speakerName?: string;
  };
};

const storyEventLabels: Record<string, string> = {
  "mother-intro": "初回会話: お母さん",
  "mother-repeat": "通常会話: お母さん",
  "mayor-departure": "初回会話: 町長",
  "mayor-repeat": "通常会話: 町長",
  "bakery-toast": "通常会話: パン屋",
  "researcher-greeting": "通常会話: 料理研究家",
  "inn-greeting": "通常会話: 宿屋",
  "exit-locked": "出入口ロック",
  "depart-for-sakura": "出発イベント",
};

const outdoorStoryEventIds = ["exit-locked", "depart-for-sakura"] as const;

const createFoodTownOutdoorEntries = (): DialogueEditorEntry[] => [
  ...FOOD_TOWN_NPC_DEFINITIONS.map((npc) => ({
    areaId: "food-town",
    areaLabel: "フードタウン",
    mapId: "food-town-outdoor",
    mapLabel: "フードタウン屋外 (food-town-outdoor)",
    npcId: npc.id,
    npcLabel: `${npc.name} (${npc.id})`,
    dialogueId: npc.dialogueId,
    dialogueLabel: `通常会話 (${npc.dialogueId})`,
    dialogue: FOOD_TOWN_DIALOGUES[npc.dialogueId],
  })),
  ...outdoorStoryEventIds.map((eventId) => {
    const dialogue = FOOD_TOWN_STORY_EVENTS[eventId];
    return {
      areaId: "food-town",
      areaLabel: "フードタウン",
      mapId: "food-town-outdoor",
      mapLabel: "フードタウン屋外 (food-town-outdoor)",
      npcId: "food-town-outdoor-events",
      npcLabel: "屋外イベント / 出入口 (food-town-outdoor-events)",
      dialogueId: dialogue.id,
      dialogueLabel: `${storyEventLabels[dialogue.id] ?? "イベント"} (${dialogue.id})`,
      dialogue,
    };
  }),
];

const createFoodTownInteriorEntries = (): DialogueEditorEntry[] => {
  const eventIdsByInteriorId = {
    hero_home: ["mother-intro", "mother-repeat"],
    mayor_house: ["mayor-departure", "mayor-repeat"],
    bakery: ["bakery-toast"],
    researcher: ["researcher-greeting"],
    inn: ["inn-greeting"],
  } as const;

  return FOOD_TOWN_INTERIOR_DEFINITIONS.flatMap((interior) =>
    eventIdsByInteriorId[interior.id].map((eventId) => {
      const dialogue = FOOD_TOWN_STORY_EVENTS[eventId];
      return {
        areaId: "food-town",
        areaLabel: "フードタウン",
        mapId: interior.id,
        mapLabel: `${interior.displayName} (${interior.id})`,
        npcId: interior.npc.id,
        npcLabel: `${interior.npc.name} (${interior.npc.id})`,
        dialogueId: dialogue.id,
        dialogueLabel: `${storyEventLabels[dialogue.id] ?? dialogue.id} (${dialogue.id})`,
        dialogue,
      };
    }),
  );
};

export const DIALOGUE_EDITOR_ENTRIES = [
  ...createFoodTownOutdoorEntries(),
  ...createFoodTownInteriorEntries(),
] as const satisfies readonly DialogueEditorEntry[];

export const DIALOGUE_EDITOR_CHARACTER_OPTIONS = DIALOGUE_PORTRAIT_DEFINITIONS.map((definition) => ({
  characterId: definition.characterId as DialogueCharacterId,
  displayName: definition.displayName,
}));
