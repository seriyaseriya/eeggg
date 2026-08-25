import type { BgmId } from "@/features/audio/logic/bgmTypes";
import type { EnemyBattleScaling } from "@/features/battle/types";
import type { FoodStats } from "@/features/food/types";

export type ExplorationAreaId = "exploration-area-1" | "exploration-area-1-return" | "exploration-area-2";
export type ExplorationRunKind = "first" | "normal";

export type ExplorationPhase =
  | "entering"
  | "walking"
  | "resolving-event"
  | "event"
  | "leaving";

export type ExplorationScrollDirection = "left" | "right";

export type ExplorationAreaDefinition = {
  id: ExplorationAreaId;
  name: string;
  description: string;
  backgroundImagePath: string;
  fallbackBackground: string;
  walkingDurationMs: number;
  backgroundScrollDurationMs: number;
  backgroundScrollDirection: ExplorationScrollDirection;
  backgroundScrollDistancePercent: number;
  walkingSegmentScrollDistancePercent: number;
  eventTableId: ExplorationEventTableId;
  firstExplorationSteps: readonly ExplorationStepDefinition[];
  steps: readonly ExplorationStepDefinition[];
  bgmId: BgmId;
  routeLabel: string;
  heroImagePath: string;
  heroAlt: string;
  heroHeightPercent: number;
  heroXPercent: number;
  heroBottomPercent: number;
  heroStartXPercent?: number;
  fastForwardMultiplier: number;
};

export type ExplorationState = {
  areaId: ExplorationAreaId;
  currentEventId: ExplorationEventId | null;
  currentStepIndex: number;
  phase: ExplorationPhase;
  runKind: ExplorationRunKind;
};

export type ExplorationStateEvent =
  | { type: "fade-in-complete" }
  | { type: "walking-complete" }
  | { type: "event-ready"; eventId: ExplorationEventId }
  | { type: "event-complete" }
  | { type: "leave" };

export type ExplorationEventType =
  | "normal-battle"
  | "rare-battle"
  | "strong-battle"
  | "friend"
  | "fe"
  | "nothing"
  | "fixed-arrival";

export type ExplorationEventId =
  | "area1-tutorial-battle"
  | "area1-normal-battle"
  | "area1-rare-battle"
  | "area1-strong-battle"
  | "area1-friend"
  | "area1-fe"
  | `area1-nothing-${string}`
  | "area1-arrive-sakura-branch"
  | "area1-main-route-end"
  | "area1-food-town-return-end"
  | "area2-main-route-end";

export type ExplorationEventTableId = "area1-random-events";
export type ExplorationEventPoolId = "area1-nothing-events";
export type ExplorationBattleAreaBand = "food-town-to-sakura-road" | "sakura-road-to-sakura-town";

export type ExplorationEnemyDefinition = {
  foodId: string;
  inheritedStatBonuses?: FoodStats;
  battleScaling?: EnemyBattleScaling;
  level: number;
};

export type ExplorationBattleRewardDefinition = {
  experiencePerEnemy?: number;
  experiencePerBattle?: number;
  fePerEnemy?: number;
  fePerBattle?: number;
  recipeDropRate: number;
  recipeDropRatesByFoodId?: Readonly<Record<string, number>>;
};

export type ExplorationBattleEventDefinition = {
  areaBand: ExplorationBattleAreaBand;
  enemyCandidates?: readonly ExplorationEnemyDefinition[];
  enemyPartyCandidates?: readonly (readonly ExplorationEnemyDefinition[])[];
  maxEnemyCount: number;
  reward: ExplorationBattleRewardDefinition;
  startsBattle: boolean;
};

export type ExplorationFriendCandidateDefinition = {
  foodId: string;
  level: number;
};

export type ExplorationFeRewardDefinition = {
  id: "large" | "medium" | "small";
  label: string;
  amount: number;
  weight: number;
};

export type ExplorationEventChoiceDefinition = {
  id: string;
  label: string;
  resultText: string;
  action?: "start-battle" | "start-sakura-road" | "start-food-town-return" | "start-sakura-town-route" | "return-food-town" | "continue";
};

export type RandomExplorationEventDefinition = {
  id: ExplorationEventId;
  source: "random";
  type: Exclude<ExplorationEventType, "fixed-arrival">;
  title: string;
  description: string;
  iconKey?: string;
  imagePath?: string;
  battle?: ExplorationBattleEventDefinition;
  choices: readonly ExplorationEventChoiceDefinition[];
  feRewards?: readonly ExplorationFeRewardDefinition[];
  friendCandidates?: readonly ExplorationFriendCandidateDefinition[];
};

export type FixedExplorationEventDefinition = {
  id: ExplorationEventId;
  source: "fixed";
  type: "fixed-arrival";
  title: string;
  description: string;
  iconKey?: string;
  imagePath?: string;
  choices: readonly ExplorationEventChoiceDefinition[];
};

export type ExplorationEventDefinition =
  | RandomExplorationEventDefinition
  | FixedExplorationEventDefinition;

export type ExplorationDirectEventTableEntry = {
  eventId: ExplorationEventId;
  eventPoolId?: never;
  weight: number;
};

export type ExplorationPoolEventTableEntry = {
  eventId?: never;
  eventPoolId: ExplorationEventPoolId;
  weight: number;
};

export type ExplorationEventTableEntry =
  | ExplorationDirectEventTableEntry
  | ExplorationPoolEventTableEntry;

export type ExplorationEventTableDefinition = {
  id: ExplorationEventTableId;
  areaId: ExplorationAreaId;
  entries: readonly ExplorationEventTableEntry[];
};

export type ExplorationEventPoolDefinition = {
  id: ExplorationEventPoolId;
  eventIds: readonly ExplorationEventId[];
};

export type ExplorationStepDefinition =
  | { kind: "random" }
  | { kind: "fixed"; eventId: ExplorationEventId };

export type ExplorationEventPresentationPhase = "prompt" | "result";

export type ExplorationEventViewModel = {
  eventId: ExplorationEventId;
  eventType: ExplorationEventType;
  typeLabel: string;
  title: string;
  description: string;
  imagePath?: string;
  choices: readonly {
    action?: "start-battle" | "start-sakura-road" | "start-food-town-return" | "start-sakura-town-route" | "return-food-town" | "continue";
    id: string;
    label: string;
  }[];
  isChoiceListVisible: boolean;
  selectedChoiceIndex: number;
  presentationPhase: ExplorationEventPresentationPhase;
  resultText?: string;
  confirmLabel: string;
};

export type ExplorationViewModel = {
  areaId: ExplorationAreaId;
  areaName: string;
  description: string;
  phase: ExplorationPhase;
  routeLabel: string;
  statusLabel: string;
  canFastForward: boolean;
  showWalkingScene: boolean;
  showEventOverlay: boolean;
};
