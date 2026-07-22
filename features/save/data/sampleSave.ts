import type { PlayerSaveData } from "@/features/save/types";
import {
  foodId,
  foodInstanceId,
  modifierId,
  moveId,
  recipeId,
  saveId,
} from "@/features/game/types/ids";

export const samplePlayerSaveData = {
  id: saveId("save_sample"),
  saveVersion: 2,
  heroInstanceId: foodInstanceId("food_instance_hero_001"),
  fe: 120,
  partyInstanceIds: [foodInstanceId("food_instance_hero_001")],
  ownedFoods: [
    {
      instanceId: foodInstanceId("food_instance_hero_001"),
      foodId: foodId("food_egg"),
      level: 3,
      experience: 80,
      stats: {
        hp: 20,
        attack: 8,
        defense: 9,
        sp: 16,
      },
      progressionStatBonuses: {
        hp: 0,
        attack: 0,
        defense: 0,
        sp: 0,
      },
      inheritedStatBonuses: {
        hp: 0,
        attack: 0,
        defense: 0,
        sp: 0,
      },
      knownMoveIds: [moveId("move_common_egg_01")],
      modifierIds: [],
      miracleCookingCount: 0,
      parentInstanceIds: [],
      createdAt: "2026-07-10T00:00:00.000Z",
      isHero: true,
      heroName: "タマゴゥ！",
      heroBonus: {
        multiplier: {
          hp: 1.1,
          sp: 1.1,
        },
        flatBonus: {
          attack: 1,
          defense: 1,
        },
      },
    },
    {
      instanceId: foodInstanceId("food_instance_bread_001"),
      foodId: foodId("food_bread"),
      level: 2,
      experience: 30,
      stats: {
        hp: 20,
        attack: 9,
        defense: 7,
        sp: 8,
      },
      progressionStatBonuses: {
        hp: 0,
        attack: 0,
        defense: 0,
        sp: 0,
      },
      inheritedStatBonuses: {
        hp: 0,
        attack: 0,
        defense: 0,
        sp: 0,
      },
      knownMoveIds: [moveId("move_common_bread_01")],
      modifierIds: [modifierId("modifier_love_filled")],
      miracleCookingCount: 0,
      parentInstanceIds: [],
      createdAt: "2026-07-10T00:00:00.000Z",
      isHero: false,
    },
  ],
  discoveredFoodIds: [foodId("food_bread"), foodId("food_egg")],
  learnedRecipeIds: [recipeId("recipe_food_egg_sandwich")],
  defeatedBossIds: [],
  storyProgress: {
    currentChapter: "opening",
    unlockedAreas: ["starting_town"],
    flags: {
      met_first_food: true,
    },
  },
  recipeMapProgress: {
    clearedStageIds: [],
    unlockedLocationIds: ["food_town", "sakura_road"],
  },
  currentWorldLocation: {
    destination: "food-town",
    position: { x: 0, y: 0, z: 4.8 },
  },
  stageExplorationStates: [],
  createdAt: "2026-07-10T00:00:00.000Z",
  updatedAt: "2026-07-10T00:00:00.000Z",
} satisfies PlayerSaveData;
