import { adventureDiaryEntryDefinitions } from "@/features/adventure-diary/data/adventureDiaryEntries";
import { deriveAdventureDiaryProgressFromSave } from "@/features/adventure-diary/logic/adventureDiary";
import type { PlayerSaveData } from "@/features/save/types";

export type AdventureDiaryEntryViewModel = {
  id: string;
  title: string;
  body: string;
  hint: string | null;
  unlocked: boolean;
};

export type AdventureDiaryViewModel = {
  chapterLabel: string;
  entries: readonly AdventureDiaryEntryViewModel[];
  unlockedCount: number;
  totalCount: number;
};

export const createAdventureDiaryViewModel = (saveData: PlayerSaveData): AdventureDiaryViewModel => {
  const progress = deriveAdventureDiaryProgressFromSave(saveData);
  const unlockedIds = new Set(progress.unlockedEntryIds);
  const entries = [...adventureDiaryEntryDefinitions]
    .sort((left, right) => left.order - right.order)
    .map((definition) => {
      const unlocked = unlockedIds.has(definition.id);
      return {
        id: definition.id,
        title: unlocked ? definition.title : "？？？",
        body: unlocked ? definition.body : "まだこのページは書かれていません。",
        hint: unlocked ? null : "hint" in definition ? definition.hint ?? null : null,
        unlocked,
      };
    });

  return {
    chapterLabel: "第1章",
    entries,
    unlockedCount: entries.filter((entry) => entry.unlocked).length,
    totalCount: entries.length,
  };
};
