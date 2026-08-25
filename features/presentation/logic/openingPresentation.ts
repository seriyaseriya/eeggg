import type { OpeningPresentationId, PlayerSaveData } from "@/features/save/types";

export type OpeningSegmentVariant = "narration" | "king";

export type OpeningSegmentDefinition = {
  id: string;
  text: string;
  durationMs: number;
  voiceId?: string;
  variant?: OpeningSegmentVariant;
};

export type OpeningCutAnimation =
  | "slow-zoom-in"
  | "slow-zoom-out"
  | "slow-pan-right"
  | "slow-pan-left"
  | "king-pullback";

export type OpeningCutDefinition = {
  id: string;
  imageSrc: string;
  animation: OpeningCutAnimation;
  segments: readonly OpeningSegmentDefinition[];
  flashSegmentId?: string;
};

export type OpeningPresentationDefinition = {
  id: OpeningPresentationId;
  audio: {
    bgmId: "opening";
    voiceVolume: number;
  };
  cuts: readonly OpeningCutDefinition[];
};

export const CHAPTER1_OPENING_PRESENTATION_ID = "presentation.opening.chapter1" as const;

export const OPENING_PRESENTATION_IDS = [CHAPTER1_OPENING_PRESENTATION_ID] as const satisfies readonly OpeningPresentationId[];

export const CHAPTER1_OPENING_DEFINITION = {
  id: CHAPTER1_OPENING_PRESENTATION_ID,
  audio: {
    bgmId: "opening",
    voiceVolume: 1,
  },
  cuts: [
    {
      id: "hungerless-humans",
      imageSrc: "/images/cinematics/opening/opening-01.png",
      animation: "slow-zoom-in",
      segments: [
        {
          id: "hungerless-humans-narration",
          text: "ある時から、人間は――\n飢えない体を獲得した。",
          durationMs: 8950,
          voiceId: "opening-narration-01",
        },
      ],
    },
    {
      id: "foods-awaken",
      imageSrc: "/images/cinematics/opening/opening-02.png",
      animation: "slow-pan-right",
      segments: [
        {
          id: "foods-awaken-narration",
          text: "食べられることがなくなった食べ物――\n“フード”たちは、意志を持って動き出した！",
          durationMs: 10150,
          voiceId: "opening-narration-02",
        },
      ],
    },
    {
      id: "king-of-food",
      imageSrc: "/images/cinematics/opening/opening-03.png",
      animation: "king-pullback",
      flashSegmentId: "king-of-food-declaration",
      segments: [
        {
          id: "king-of-food-narration",
          text: "そんなフードたちを統一したのは――\n“食べ物の王様”、キングオブフードだった！",
          durationMs: 7900,
          voiceId: "opening-narration-03",
        },
        {
          id: "king-of-food-declaration",
          text: "私に打ち勝ったものを、\n次の王とする！",
          durationMs: 9600,
          voiceId: "opening-king-01",
          variant: "king",
        },
      ],
    },
    {
      id: "foods-training",
      imageSrc: "/images/cinematics/opening/opening-04.png",
      animation: "slow-zoom-out",
      segments: [
        {
          id: "foods-training-narration",
          text: "フードたちは、\n次期キングオブフードになるべく――\n切磋琢磨を始めた！",
          durationMs: 13900,
          voiceId: "opening-narration-04",
        },
      ],
    },
    {
      id: "tamagou-story",
      imageSrc: "/images/cinematics/opening/opening-05.png",
      animation: "slow-pan-left",
      segments: [
        {
          id: "tamagou-story-narration",
          text: "これはそんな世界の――\nあるタマゴゥのお話……。",
          durationMs: 9100,
          voiceId: "opening-narration-05",
        },
      ],
    },
  ],
} as const satisfies OpeningPresentationDefinition;

export const getOpeningPresentationDefinition = (
  openingId: OpeningPresentationId = CHAPTER1_OPENING_PRESENTATION_ID,
): OpeningPresentationDefinition => {
  if (openingId === CHAPTER1_OPENING_PRESENTATION_ID) return CHAPTER1_OPENING_DEFINITION;
  return CHAPTER1_OPENING_DEFINITION;
};

export const isOpeningPresentationCompleted = (saveData: PlayerSaveData, openingId: OpeningPresentationId): boolean =>
  saveData.presentationProgress.completedOpeningIds.includes(openingId);

export const completeOpeningPresentation = ({
  openingId,
  saveData,
}: {
  openingId: OpeningPresentationId;
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  if (saveData.presentationProgress.completedOpeningIds.includes(openingId)) return saveData;
  return {
    ...saveData,
    presentationProgress: {
      ...saveData.presentationProgress,
      completedOpeningIds: [...saveData.presentationProgress.completedOpeningIds, openingId],
    },
  };
};
