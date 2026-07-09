import type { PlayerSaveData } from "@/features/save/types";

export const samplePlayerSaveData: PlayerSaveData = {
  id: "save_sample",
  playerName: "プレイヤー",
  heroName: "タマゴゥ！",
  ownedFoods: [
    {
      instanceId: "owned_food_001",
      foodId: "food_raw_egg",
      nickname: "タマゴゥ！",
      level: 3,
      experience: 120,
      currentHp: 18,
      modifierIds: [],
      moveIds: ["move_egg_magic"],
      parentInstanceIds: [],
    },
  ],
  inventory: [
    {
      foodId: "food_white_rice",
      count: 2,
    },
    {
      foodId: "food_bread",
      count: 1,
    },
  ],
  discoveredFoodIds: ["food_raw_egg", "food_white_rice", "food_bread"],
  encyclopediaFoodIds: ["food_raw_egg", "food_white_rice", "food_bread"],
  knownCookingRecipeIds: ["recipe_egg_sandwich"],
  knownEvolutionRecipeIds: ["evolution_fried_egg"],
  unlockedModifierIds: ["modifier_spicy"],
  defeatedGoldenFoodIds: [],
  createdAt: "2026-07-10T00:00:00.000Z",
  updatedAt: "2026-07-10T00:00:00.000Z",
};
