import type { PlayerSaveData } from "@/features/save/types";

export type AdventureDiaryEntryId =
  | "chapter1_departure"
  | "chapter1_sakura_road_arrival"
  | "chapter1_conveyor_sushi_defeated"
  | "chapter1_sakura_town_arrival"
  | "chapter1_three_sushi_collected"
  | "chapter1_premium_sushi_defeated"
  | "first_normal_cooking"
  | "first_miracle_cooking";

export type AdventureDiaryEntryDefinition = {
  id: AdventureDiaryEntryId;
  title: string;
  body: string;
  category: "chapter1" | "cooking";
  order: number;
  hint?: string;
};

export type AdventureDiaryProgress = {
  unlockedEntryIds: readonly AdventureDiaryEntryId[];
};

export const createInitialAdventureDiaryProgress = (): AdventureDiaryProgress => ({
  unlockedEntryIds: ["chapter1_departure"],
});

export const unlockAdventureDiaryEntry = ({
  entryId,
  saveData,
}: {
  entryId: AdventureDiaryEntryId;
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  const current = saveData.adventureDiaryProgress ?? createInitialAdventureDiaryProgress();
  if (current.unlockedEntryIds.includes(entryId)) return saveData;
  return {
    ...saveData,
    adventureDiaryProgress: {
      unlockedEntryIds: [...current.unlockedEntryIds, entryId],
    },
  };
};

export const deriveAdventureDiaryProgressFromSave = (saveData: PlayerSaveData): AdventureDiaryProgress => {
  const current = saveData.adventureDiaryProgress ?? createInitialAdventureDiaryProgress();
  const ids = new Set<AdventureDiaryEntryId>(current.unlockedEntryIds);
  ids.add("chapter1_departure");

  const location = saveData.currentWorldLocation;
  const recipeMap = saveData.recipeMapProgress;
  const flags = saveData.storyProgress.flags;

  if (location.destination === "sakura-road" || location.destination === "sakura-stage" || recipeMap.clearedStageIds.includes("sakura_road")) {
    ids.add("chapter1_sakura_road_arrival");
  }
  if (recipeMap.clearedStageIds.includes("sakura_road") || saveData.defeatedBossIds.includes("boss_sakura_road" as never)) {
    ids.add("chapter1_conveyor_sushi_defeated");
  }
  if (location.destination === "sakura-stage" || recipeMap.unlockedLocationIds.includes("sakura_town")) {
    ids.add("chapter1_sakura_town_arrival");
  }
  if (
    flags.sakuraTownSushiMaguroObtained &&
    flags.sakuraTownSushiTamagoObtained &&
    flags.sakuraTownSushiIkuraObtained
  ) {
    ids.add("chapter1_three_sushi_collected");
  }
  if (flags.sakuraTownPremiumSushiDefeated || saveData.defeatedBossIds.includes("premium_sushi" as never)) {
    ids.add("chapter1_premium_sushi_defeated");
  }

  return { unlockedEntryIds: [...ids] };
};
