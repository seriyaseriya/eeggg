import type { AreaIntroPresentationId, PlayerSaveData, PresentationProgress } from "@/features/save/types";
import { OPENING_PRESENTATION_IDS } from "@/features/presentation/logic/openingPresentation";

export type AreaIntroAreaId = "food-town" | "sakura-road" | "sakura-town";

export type AreaIntroDefinition = {
  id: AreaIntroPresentationId;
  areaId: AreaIntroAreaId;
  imageSrc: string;
  title: string;
  subtitle?: string;
  durationMs: number;
};

export const AREA_INTRO_DEFINITIONS = [
  {
    id: "presentation.areaIntro.foodTown",
    areaId: "food-town",
    imageSrc: "/images/cinematics/area-intros/food-town.png",
    title: "フードタウン",
    subtitle: "タマゴゥの旅が始まる町",
    durationMs: 3200,
  },
  {
    id: "presentation.areaIntro.sakuraRoad",
    areaId: "sakura-road",
    imageSrc: "/images/cinematics/area-intros/sakura-road.png",
    title: "サクラ街道",
    subtitle: "サクラの町へ続く道",
    durationMs: 3200,
  },
  {
    id: "presentation.areaIntro.sakuraTown",
    areaId: "sakura-town",
    imageSrc: "/images/cinematics/area-intros/sakura-town.png",
    title: "サクラの町",
    subtitle: "御神木を抱く花の町",
    durationMs: 3200,
  },
] as const satisfies readonly AreaIntroDefinition[];

export const AREA_INTRO_PRESENTATION_IDS = AREA_INTRO_DEFINITIONS.map((definition) => definition.id);

export const createInitialPresentationProgress = (): PresentationProgress => ({
  completedAreaIntroIds: [],
  completedOpeningIds: [],
});

export const createCompletedPresentationProgress = (): PresentationProgress => ({
  completedAreaIntroIds: [...AREA_INTRO_PRESENTATION_IDS],
  completedOpeningIds: [...OPENING_PRESENTATION_IDS],
});

export const getAreaIntroDefinition = (areaId: AreaIntroAreaId): AreaIntroDefinition =>
  AREA_INTRO_DEFINITIONS.find((definition) => definition.areaId === areaId) ?? AREA_INTRO_DEFINITIONS[0];

export const isAreaIntroCompleted = (saveData: PlayerSaveData, areaId: AreaIntroAreaId): boolean => {
  const definition = getAreaIntroDefinition(areaId);
  return saveData.presentationProgress.completedAreaIntroIds.includes(definition.id);
};

export const completeAreaIntroPresentation = ({
  areaId,
  saveData,
}: {
  areaId: AreaIntroAreaId;
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  const definition = getAreaIntroDefinition(areaId);
  if (saveData.presentationProgress.completedAreaIntroIds.includes(definition.id)) return saveData;
  return {
    ...saveData,
    presentationProgress: {
      ...saveData.presentationProgress,
      completedAreaIntroIds: [...saveData.presentationProgress.completedAreaIntroIds, definition.id],
    },
  };
};
