import type { PlayerSaveData, TutorialId, TutorialProgress } from "@/features/save/types";

export const TUTORIAL_IDS = [
  "basic-movement",
  "mayor-travel-preparation",
  "menu",
  "formation",
  "save",
  "first-battle",
  "first-recipe-guidance",
  "normal-cooking",
  "miracle-cooking",
  "first-level-up",
] as const satisfies readonly TutorialId[];

export const createInitialTutorialProgress = (): TutorialProgress => ({
  completedIds: [],
});

export const createCompletedTutorialProgress = (): TutorialProgress => ({
  completedIds: [...TUTORIAL_IDS],
});

export const copyTutorialProgress = (progress: TutorialProgress): TutorialProgress => ({
  completedIds: [...new Set(progress.completedIds)],
});

export const isTutorialCompleted = (
  saveData: Pick<PlayerSaveData, "tutorialProgress">,
  tutorialId: TutorialId,
) => saveData.tutorialProgress.completedIds.includes(tutorialId);

export const completeTutorial = ({
  saveData,
  tutorialId,
}: {
  saveData: PlayerSaveData;
  tutorialId: TutorialId;
}): PlayerSaveData => {
  if (isTutorialCompleted(saveData, tutorialId)) return saveData;

  return {
    ...saveData,
    tutorialProgress: {
      completedIds: [...saveData.tutorialProgress.completedIds, tutorialId],
    },
  };
};

export const hasCompletedFirstExplorationTutorial = (
  saveData: Pick<PlayerSaveData, "tutorialProgress">,
) => isTutorialCompleted(saveData, "first-battle");
