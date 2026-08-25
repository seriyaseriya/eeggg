"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BgmController } from "@/features/audio/components/BgmController";
import { BattleResultSePlayer } from "@/features/audio/components/BattleResultSePlayer";
import type { BattleSeCue } from "@/features/audio/logic/battleSeTypes";
import { resolveBgmIdForGameState } from "@/features/audio/logic/resolveBgmIdForGameState";
import { BattleContainer, type BattleCompletionResult } from "@/features/battle/components/BattleContainer";
import { getEnemyFormalSkillLoadout } from "@/features/battle/data/enemyFormalSkillLoadouts";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import { beginPlayerCommandSelection } from "@/features/battle/logic/battleActionSelection";
import { createDungeonBattleRequest } from "@/features/battle/logic/battleNavigation";
import { createBattleSession, type BattleDefinition } from "@/features/battle/logic/battleSession";
import { createBattleState } from "@/features/battle/logic/createBattleState";
import type { BattleEnemyInput, BattleRewardDefinition, BattleRewardViewModel, BattleState } from "@/features/battle/types";
import { MiracleCookingContainer } from "@/features/cooking/components/MiracleCookingContainer";
import { sampleEvolutionRules, sampleRecipeDefinitions } from "@/features/cooking/data/recipes";
import type { RecipeDefinition } from "@/features/cooking/types";
import { DialogueOverlay } from "@/features/dialogue/components/DialogueOverlay";
import type { DialogueDefinition } from "@/features/dialogue/logic/dialogueTypes";
import { createEncyclopediaPageViewModel } from "@/features/encyclopedia/logic/createEncyclopediaViewModel";
import { createAdventureDiaryViewModel } from "@/features/adventure-diary/logic/createAdventureDiaryViewModel";
import {
  applyExplorationBattleVictoryRewards,
  applyExplorationCompanionJoin,
  applyExplorationFeReward,
  createExplorationBattleStartDefinition,
  ExplorationScene,
  type ExplorationCompanionJoinRequest,
  type ExplorationResolvedEventResult,
  type ExplorationAreaId,
  type ExplorationBattleRequest,
  type ExplorationBattleStartDefinition,
  type ExplorationRunKind,
  type ExplorationState,
} from "@/features/exploration";
import { experienceTables } from "@/features/food/data/experienceTables";
import { foodCatalog } from "@/features/food/data/foods";
import { growthCurves } from "@/features/food/data/growthCurves";
import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import { normalizeFoodNickname, resolveOwnedFoodDisplayName } from "@/features/food/logic/ownedFoodDisplayName";
import type { FoodMasterSkeleton, FoodStats } from "@/features/food/types";
import { FoodTownInteriorScene } from "@/features/food-town/components/FoodTownInteriorScene";
import { FoodTownScene } from "@/features/food-town/components/FoodTownScene";
import { isFoodTownInteriorId } from "@/features/food-town/logic/foodTownInteriorDefinitions";
import {
  canLeaveFoodTownForSakura,
  FOOD_TOWN_STORY_START_POSITION,
  getFoodTownStoryEvent,
  getFoodTownStoryObjective,
  getNextFoodTownStoryProgressAfterEvent,
  applyFoodTownStoryProgressToSaveData,
  type FoodTownStoryEventDefinition,
  type FoodTownStoryEventId,
  type FoodTownStoryProgress,
} from "@/features/food-town/logic/foodTownStory";
import { GameViewport } from "@/features/game-shell/components/GameViewport";
import { WorldDebugMenu } from "@/features/debug/components/WorldDebugMenu";
import { AreaIntroPresentation } from "@/features/presentation/components/AreaIntroPresentation";
import { OpeningPresentation } from "@/features/presentation/components/OpeningPresentation";
import {
  completeAreaIntroPresentation,
  getAreaIntroDefinition,
  isAreaIntroCompleted,
  type AreaIntroAreaId,
} from "@/features/presentation/logic/areaIntroPresentation";
import {
  CHAPTER1_OPENING_PRESENTATION_ID,
  completeOpeningPresentation,
  getOpeningPresentationDefinition,
  isOpeningPresentationCompleted,
} from "@/features/presentation/logic/openingPresentation";
import {
  createInitialRecipeBookMapProgress,
  RECIPE_MAP_DEFINITION,
  RecipeMapScene,
  type RecipeMapNodeId,
  type RecipeMapTravelRequest,
} from "@/features/recipe-map";
import { SakuraRoadScene } from "@/features/sakura-road/components/SakuraRoadScene";
import { SAKURA_ROAD_DEFINITION } from "@/features/sakura-road/logic/sakuraRoadDefinition";
import { SakuraStageScene } from "@/features/sakura-stage/components/SakuraStageScene";
import {
  isSakuraStage2DMapId,
  resolveSakuraStage2DPlayerPosition,
} from "@/features/sakura-stage/logic/sakuraStage2DMapDefinitions";
import { getSakuraStageClearDefinitionById } from "@/features/sakura-stage/logic/sakuraStageClearDefinition";
import { SAKURA_STAGE_DEFINITION } from "@/features/sakura-stage/logic/sakuraStageDefinition";
import {
  SAKURA_TOWN_CHICKEN_RECIPE_ID,
  SAKURA_TOWN_PHASE3_FLAG_IDS,
  SAKURA_TOWN_PRINCE_RA_DEFEAT_DIALOGUE_ID,
  SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID,
  SAKURA_TOWN_PRINCE_RA_NPC_ID,
  SAKURA_TOWN_PRINCE_RA_VICTORY_DIALOGUE_ID,
  SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID,
  SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID,
  applySakuraTownPrinceRaFirstMeetingComplete,
  applySakuraTownPremiumSushiBossVictoryFlags,
  applySakuraTownPremiumSushiVictory,
  applySakuraTownStoryEvent,
  getCompletedSakuraTownStoryFlagIds,
  getCompletedSakuraTownStoryEventIds,
  getSakuraTownStoryObjective,
  getSakuraTownStoryProgress,
} from "@/features/sakura-stage/logic/sakuraTownStoryProgress";
import type { StageSakuraRoadReturnState } from "@/features/stage/components/StageScene";
import { StageClearScreen } from "@/features/stage-clear/components/StageClearScreen";
import { createStageClearResult } from "@/features/stage-clear/logic/createStageClearResult";
import type { StageClearResult } from "@/features/stage-clear/logic/stageClearDefinition";
import { TitleScene } from "@/features/title/components/TitleScene";
import { getWorldSceneRoute, type WorldDestinationId } from "@/features/world/logic/worldNavigation";
import {
  foodId,
  foodInstanceId,
  recipeId,
  saveId,
  type FoodId,
  type FoodInstanceId,
  type RecipeId,
  type SkillId,
} from "@/features/game/types/ids";
import { MenuContainer } from "@/features/menu/components/MenuContainer";
import type {
  MenuEncyclopediaPageData,
  MenuFoodListPageData,
  MenuFormationFoodViewModel,
  MenuFormationPageData,
  MenuRecipeMapPageData,
  MenuSavePageData,
  MenuSkillEquipmentPageData,
} from "@/features/menu/components/MenuPage";
import { createOwnedFoodListViewModel } from "@/features/owned-food/logic/createOwnedFoodViewModel";
import { getNextMenuTabId, type MenuTabId } from "@/features/menu/components/MenuTabs";
import {
  equipSkillInSlot,
  getKnownSkillIds,
  unequipSkill,
} from "@/features/skills/logic/skillEquipment";
import { applyPartyFormationToPlayerSaveData } from "@/features/save/logic/applyPartyFormationToSave";
import { applyRecipeRewardsToPlayerSaveData } from "@/features/save/logic/applyRecipeRewardsToSave";
import { createSaveSnapshot } from "@/features/save/logic/createSaveSnapshot";
import {
  applyDungeonStageClearToRecipeMapProgress,
  applyRecipeMapProgressToPlayerSaveData,
  createInitialRecipeMapProgress,
} from "@/features/save/logic/recipeMapProgress";
import type { OpeningPresentationId, PlayerSaveData, RecipeMapProgress, SavedStageExplorationState, SavedWorldLocation, TutorialId } from "@/features/save/types";
import { localStorageAdapter } from "@/features/save/storage/localStorageAdapter";
import { removePlayerSaveData, savePlayerSaveData } from "@/features/save/storage/playerSaveStorage";
import {
  continuePlayerSave,
  hasLoadablePlayerSave,
  startNewPlayerSave,
} from "@/features/save/storage/titleSaveActions";
import { TutorialOverlay, type TutorialPage } from "@/features/tutorial/components/TutorialOverlay";
import { completeTutorial, isTutorialCompleted } from "@/features/tutorial/logic/tutorialProgress";
import { RealtimeEncounterBattleContainer } from "@/features/battle-realtime/components/RealtimeEncounterBattleContainer";
import {
  createRealtimeProductionBattleInputFromBattleDefinition,
  type RealtimeProductionBattleInput,
} from "@/features/battle-realtime/logic/realtimeProductionAdapter";

type SaveAvailability = "checking" | "available" | "missing" | "error";
type ManualSaveStatus = "idle" | "saving" | "success" | "error";
type RecipeMapLocationId =
  | "food_town"
  | "sakura_road"
  | "sakura_town"
  | "port"
  | "mozzarella_town"
  | "burger_village"
  | "snow_castle"
  | "king_of_castle";
type DungeonId = "sakura_road";
type FoodTownFacilityId =
  | "hero_home"
  | "mayor_house"
  | "miracle_pot"
  | "inn"
  | "bakery"
  | "researcher"
  | "mayor_hidden_chest"
  | "recipe_map_exit";

type DungeonStageDefinition = {
  id: string;
  name: string;
  enemyFoodIds: readonly FoodId[];
  enemyExperience: number;
  rewardDefinition: BattleRewardDefinition;
  recipeRewardIds: readonly RecipeId[];
  isBoss: boolean;
  description: string;
};

type DungeonDefinition = {
  id: DungeonId;
  name: string;
  stages: readonly DungeonStageDefinition[];
  clearUnlockLocationIds: readonly RecipeMapLocationId[];
};

type BattleInput = {
  source: "dungeon-stage";
  battleEngine: "legacy";
  dungeonId: DungeonId;
  stageId: string;
  battleState: BattleState;
  rewardDefinition: BattleRewardDefinition;
} | {
  source: "dungeon-stage";
  battleEngine: "realtime";
  dungeonId: DungeonId;
  stageId: string;
  realtimeBattleInput: RealtimeProductionBattleInput;
  rewardDefinition: BattleRewardDefinition;
} | {
  source: "dungeon-encounter";
  battleEngine: "legacy";
  battleDefinition: BattleDefinition;
  battleState: BattleState;
  rewardDefinition: BattleRewardDefinition;
} | {
  source: "dungeon-encounter";
  battleEngine: "realtime";
  battleDefinition: BattleDefinition;
  realtimeBattleInput: RealtimeProductionBattleInput;
  rewardDefinition: BattleRewardDefinition;
} | {
  source: "exploration";
  battleEngine: "legacy";
  battleDefinition: ExplorationBattleStartDefinition;
  battleType: "normal" | "rare" | "strong";
  eventId: ExplorationBattleRequest["eventId"];
  returnState: ExplorationState;
  battleState: BattleState;
  rewardDefinition: BattleRewardDefinition;
} | {
  source: "exploration";
  battleEngine: "realtime";
  battleDefinition: ExplorationBattleStartDefinition;
  battleType: "normal" | "rare" | "strong";
  eventId: ExplorationBattleRequest["eventId"];
  returnState: ExplorationState;
  realtimeBattleInput: RealtimeProductionBattleInput;
  rewardDefinition: BattleRewardDefinition;
};

type SakuraRoadBossEventState = {
  phase: "recognition" | "recipe" | "send";
  recipeMessage: string | null;
};

type DungeonReturnState = {
  defeatedEnemySymbolIds?: readonly string[];
  ignoredEnemySymbolId?: string;
  mapId: string;
  playerPosition: readonly [number, number, number];
};

type SakuraStageReturnState = {
  defeatedBossGateIds?: readonly string[];
  defeatedEnemySymbolIds?: readonly string[];
  ignoredEnemySymbolId?: string;
  initialDialogueId?: string;
  mapId: string;
  openedChestIds?: readonly string[];
  playerPosition: readonly [number, number, number];
  sparringVictoryIds?: readonly string[];
  stageClearResult?: StageClearResult;
};

type GameView =
  | { type: "title" }
  | { type: "food-town" }
  | { type: "recipe-map" }
  | { type: "exploration"; areaId: ExplorationAreaId; runKind: ExplorationRunKind; returnState?: ExplorationState }
  | { type: "sakura-road"; returnState?: DungeonReturnState }
  | { type: "sakura-stage"; returnState?: SakuraStageReturnState }
  | { type: "dungeon"; dungeonId: DungeonId }
  | { type: "battle"; battleInput: BattleInput };

type FoodTownFacilityDefinition = {
  id: FoodTownFacilityId;
  name: string;
  description: string;
  position: { x: number; z: number };
  interactionRadius: number;
  interactionBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  positionClassName: string;
  accent: string;
};

const defaultHeroName = "タマゴゥ！";

const sakuraRoadDungeon = {
  id: "sakura_road",
  name: "サクラ街道",
  clearUnlockLocationIds: ["sakura_town"],
  stages: [
    {
      id: "sakura_road_stage_1",
      name: "1マップ目",
      enemyFoodIds: [foodId("food_jelly")],
      enemyExperience: 0,
      rewardDefinition: { partyExperience: 80, earnedFe: 40 },
      recipeRewardIds: [recipeId("recipe_food_chocolate")],
      isBoss: false,
      description: "やさしい通常戦です。",
    },
    {
      id: "sakura_road_stage_2",
      name: "2マップ目",
      enemyFoodIds: [foodId("food_chicken"), foodId("food_fish")],
      enemyExperience: 90,
      rewardDefinition: { partyExperience: 120, earnedFe: 70 },
      recipeRewardIds: [recipeId("recipe_food_fried-chicken")],
      isBoss: false,
      description: "少し強い通常戦です。",
    },
    {
      id: "sakura_road_stage_3",
      name: "ミニボス",
      enemyFoodIds: [foodId("food_toast")],
      enemyExperience: 220,
      rewardDefinition: { partyExperience: 180, earnedFe: 110 },
      recipeRewardIds: [recipeId("recipe_food_toast")],
      isBoss: true,
      description: "サクラ街道の奥で待つ強敵です。",
    },
  ],
} as const satisfies DungeonDefinition;

const dungeonDefinitions = [sakuraRoadDungeon] as const satisfies readonly DungeonDefinition[];

const createRecipeRewardMessage = (
  recipeIds: readonly RecipeId[],
  recipeDefinitions: readonly Pick<RecipeDefinition, "id" | "name">[],
) => {
  if (recipeIds.length <= 0) return null;

  const recipeNames = recipeIds.map((learnedRecipeId) => {
    const recipeDefinition = recipeDefinitions.find((recipe) => recipe.id === learnedRecipeId);
    return recipeDefinition?.name ?? String(learnedRecipeId);
  });

  return [
    "レシピを手に入れた！",
    ...recipeNames.map((recipeName) => `${recipeName}のレシピを覚えた！`),
  ].join("\n");
};

const createBattleResultRecipeRewards = ({
  learnedRecipeIds,
  recipeDefinitions,
  recipeIds,
}: {
  learnedRecipeIds: readonly RecipeId[];
  recipeDefinitions: readonly Pick<RecipeDefinition, "id" | "name">[];
  recipeIds: readonly RecipeId[];
}): NonNullable<BattleRewardViewModel["recipeRewards"]> => {
  const learnedRecipes = new Set(learnedRecipeIds);
  const displayedRecipes = new Set<RecipeId>();
  return recipeIds.flatMap((targetRecipeId) => {
    if (learnedRecipes.has(targetRecipeId) || displayedRecipes.has(targetRecipeId)) return [];
    const recipeDefinition = recipeDefinitions.find((recipe) => recipe.id === targetRecipeId);
    if (!recipeDefinition) return [];
    displayedRecipes.add(targetRecipeId);
    return [{ name: recipeDefinition.name }];
  });
};

const applyBattleResultRecipeRewardsForPresentation = ({
  recipeIds,
  saveData,
}: {
  recipeIds: readonly RecipeId[];
  saveData: PlayerSaveData;
}): {
  recipeRewards?: BattleRewardViewModel["recipeRewards"];
  saveData: PlayerSaveData;
} => {
  const recipeRewards = createBattleResultRecipeRewards({
    learnedRecipeIds: saveData.learnedRecipeIds,
    recipeDefinitions: sampleRecipeDefinitions,
    recipeIds,
  });
  if (recipeRewards.length <= 0) {
    return { saveData, recipeRewards: undefined };
  }
  return {
    saveData: applyRecipeRewardsToPlayerSaveData({
      saveData,
      recipeIds,
      recipeDefinitions: sampleRecipeDefinitions,
    }),
    recipeRewards,
  };
};

const tutorialRecipeMessage =
  "レシピを入手しました！\n\nフードタウンへ戻り、\n調理窯で通常調理を行いましょう！";

const tutorialDefinitions: Record<TutorialId, readonly TutorialPage[]> = {
  "basic-movement": [
    {
      title: "まずは歩いてみよう",
      body: "WASDキー、または方向キーで移動できます。\n近くの人や建物には、決定キーで話したり調べたりできます。",
    },
  ],
  "mayor-travel-preparation": [
    {
      title: "旅の準備",
      body: "町長「旅に出るなら、料理本メニューも覚えておくとよいぞ。」\nメニューでは仲間の編成やセーブができます。",
    },
  ],
  menu: [
    {
      title: "料理本メニュー",
      body: "ここでは仲間の確認、編成、セーブなどができます。\n右側のしおりからページを選んでください。",
    },
  ],
  formation: [
    {
      title: "編成",
      body: "パーティは最大3体です。\n所持フードから、旅に連れていく仲間を入れ替えられます。",
    },
  ],
  save: [
    {
      title: "セーブ",
      body: "セーブページでは、現在の進行を保存できます。\n大事なイベントの前後では、こまめに保存しておくと安心です。",
    },
  ],
  "first-battle": [
    { title: "はじめてのバトル", body: "通常攻撃はSPを使わずに行動できます。\nまずは相手を選んで攻撃してみましょう。" },
    { title: "技とSP", body: "技はSPを消費します。\nSPが足りない技は選べません。" },
    { title: "対象と属性", body: "技によって対象や属性が違います。\n相性がよい属性なら、より大きなダメージを狙えます。" },
  ],
  "first-recipe-guidance": [
    {
      title: "レシピを手に入れた！",
      body: "手に入れたレシピは調理に使えます。\nフードタウンの調理窯へ戻って、通常調理を試してみましょう。",
    },
  ],
  "normal-cooking": [
    { title: "通常調理", body: "レシピを持っていれば、FEを使ってフードを調理できます。" },
    { title: "レシピを選ぶ", body: "作りたいフードのレシピを選びます。\n所持しているレシピだけが表示されます。" },
    { title: "必要FE", body: "調理に必要なFEが表示されます。\nFEが足りないときは調理できません。" },
    { title: "確認して完成", body: "調理するレシピを選ぶとFEを消費し、完成したフードを確認できます。" },
  ],
  "miracle-cooking": [
    { title: "ミラクル調理", body: "フード同士を組み合わせると、新しいフードが生まれることがあります。" },
    { title: "素材を選ぶ", body: "2体以上のフードを素材として選ぶと、組み合わせから生まれる候補が表示されます。" },
    { title: "確認して調理", body: "結果を確認してから調理できます。\n通常調理とは違い、素材にしたフードは調理に使われます。" },
    { title: "完成", body: "完成画面では、新しいフード、図鑑更新、引き継がれた技を確認できます。" },
  ],
  "first-level-up": [
    {
      title: "レベルアップ",
      body: "バトルで経験値を得るとレベルが上がります。\nレベルアップでステータスが伸び、技を覚えることもあります。",
    },
  ],
};

const createSakuraBranchExplorationState = (): ExplorationState => ({
  areaId: "exploration-area-1",
  currentEventId: "area1-arrive-sakura-branch",
  currentStepIndex: 3,
  phase: "event",
  runKind: "normal",
});

const saveLocationIdToRecipeMapNodeId = (locationId: string): RecipeMapNodeId | null => {
  if (locationId === "food_town") return "food-town";
  if (locationId === "sakura_road") return "sakura-road";
  if (locationId === "sakura_town") return "sakura-town";
  if (locationId === "port") return "port";
  return null;
};

const recipeMapNodeRouteOrder: readonly RecipeMapNodeId[] = [
  "food-town",
  "exploration-area-1",
  "sakura-branch",
  "exploration-area-2",
  "sakura-town",
  "exploration-area-3",
  "port",
  "mozzarella-town",
];

const createRecipeMapSnapshot = ({
  canDepartFoodTown,
  currentNodeId,
  progress,
}: {
  canDepartFoodTown: boolean;
  currentNodeId: RecipeMapNodeId;
  progress: RecipeMapProgress;
}) => {
  const initialProgress = createInitialRecipeBookMapProgress({ canDepartFoodTown });
  const unlockedNodeIds = new Set<RecipeMapNodeId>(initialProgress.unlockedNodeIds);
  const unlockedLocationNodeIds = progress.unlockedLocationIds
    .map(saveLocationIdToRecipeMapNodeId)
    .filter((nodeId): nodeId is RecipeMapNodeId => nodeId !== null);

  for (const nodeId of unlockedLocationNodeIds) unlockedNodeIds.add(nodeId);

  const furthestUnlockedRouteIndex = Math.max(
    ...[...unlockedNodeIds, currentNodeId].map((nodeId) => recipeMapNodeRouteOrder.indexOf(nodeId)),
  );
  for (const nodeId of recipeMapNodeRouteOrder.slice(0, Math.max(0, furthestUnlockedRouteIndex) + 1)) {
    unlockedNodeIds.add(nodeId);
  }
  if (canDepartFoodTown || currentNodeId !== "food-town") {
    const currentNode = RECIPE_MAP_DEFINITION.nodes.find((node) => node.id === currentNodeId);
    for (const connectedNodeId of currentNode?.connectedNodeIds ?? []) {
      unlockedNodeIds.add(connectedNodeId);
    }
  }

  return {
    currentNodeId,
    visitedNodeIds: recipeMapNodeRouteOrder.filter(
      (nodeId) => recipeMapNodeRouteOrder.indexOf(nodeId) <= recipeMapNodeRouteOrder.indexOf(currentNodeId),
    ),
    unlockedNodeIds: [...unlockedNodeIds],
  };
};

const sakuraRoadBossRecognitionDialogue: DialogueDefinition = {
  id: "sakura-road-boss-recognition",
  partnerCharacterId: "conveyor-sushi",
  lines: [
    { speakerId: "conveyor-sushi", text: "キミを認めよう。" },
  ],
  buttonLabel: "次へ",
};

const foodTownFacilities = [
  { id: "mayor_house", name: "町長の家", description: "町長さんに町のことを聞けます。", position: { x: 0, z: -7.48 }, interactionRadius: 0.95, interactionBounds: { minX: -3.25, maxX: 3.25, minZ: -8.85, maxZ: -6.1 }, positionClassName: "left-[42%] top-[9%]", accent: "bg-[#d28d46]" },
  { id: "miracle_pot", name: "調理窯", description: "レシピ調理とミラクル調理を行う大釜です。", position: { x: 0, z: 2.1 }, interactionRadius: 2, positionClassName: "left-[47%] top-[43%]", accent: "bg-[#87a85a]" },
  { id: "hero_home", name: "主人公の家", description: "パーティと現在FEを確認できます。", position: { x: -7.35, z: 7.5 }, interactionRadius: 0.95, interactionBounds: { minX: -9.8, maxX: -4.9, minZ: 6.25, maxZ: 8.75 }, positionClassName: "left-[20%] top-[72%]", accent: "bg-[#c56b44]" },
  { id: "inn", name: "宿屋", description: "旅の疲れをいやす場所です。", position: { x: 7.6, z: 7.45 }, interactionRadius: 0.95, interactionBounds: { minX: 5.0, maxX: 10.2, minZ: 6.1, maxZ: 8.8 }, positionClassName: "left-[68%] top-[74%]", accent: "bg-[#8973bd]" },
  { id: "bakery", name: "パン屋", description: "焼きたての香りがする店です。", position: { x: -7.93, z: -2.38 }, interactionRadius: 0.9, interactionBounds: { minX: -10.2, maxX: -5.65, minZ: -3.5, maxZ: -1.25 }, positionClassName: "left-[21%] top-[32%]", accent: "bg-[#d5a14b]" },
  { id: "researcher", name: "料理研究家", description: "料理の研究をしている家です。", position: { x: 8.15, z: -2.63 }, interactionRadius: 0.9, interactionBounds: { minX: 5.85, maxX: 10.45, minZ: -3.75, maxZ: -1.5 }, positionClassName: "left-[78%] top-[29%]", accent: "bg-[#5f9aa0]" },
  { id: "mayor_hidden_chest", name: "隠し宝箱", description: "町長の家の裏に隠れている宝箱です。", position: { x: -3.55, z: -8.95 }, interactionRadius: 0.95, positionClassName: "left-[34%] top-[9%]", accent: "bg-[#d6b24c]" },
  { id: "recipe_map_exit", name: "レシピマップ出口", description: "外へ出てレシピマップへ向かいます。", position: { x: 0, z: 10.2 }, interactionRadius: 2.2, positionClassName: "left-[49%] top-[88%]", accent: "bg-[#4f8d55]" },
] as const satisfies readonly FoodTownFacilityDefinition[];

const zeroStats = (): FoodStats => ({ hp: 0, attack: 0, defense: 0, sp: 0 });

const createBrowserId = (prefix: string) => {
  if (!globalThis.crypto?.randomUUID) throw new Error("ブラウザのID生成機能を利用できません。");
  return `${prefix}_${globalThis.crypto.randomUUID()}`;
};

const getFoodDefinition = (id: FoodId | string) => {
  const foodDefinition = foodCatalog.find((food) => food.id === id);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${String(id)}.`);
  return foodDefinition;
};

const getRecipeDefinition = (id: RecipeId | string): RecipeDefinition => {
  const recipeDefinition = sampleRecipeDefinitions.find((recipe) => recipe.id === id);
  if (!recipeDefinition) throw new RangeError(`RecipeDefinition not found: ${String(id)}.`);
  return recipeDefinition;
};

const getDungeonDefinition = (id: DungeonId) => {
  const dungeon = dungeonDefinitions.find((definition) => definition.id === id);
  if (!dungeon) throw new RangeError(`DungeonDefinition not found: ${id}.`);
  return dungeon;
};

const getFirstMoveId = (foodDefinition: Pick<FoodMasterSkeleton, "id" | "levelRewards">) => {
  const moveReward = foodDefinition.levelRewards.find((reward) => reward.kind === "move");
  if (!moveReward) throw new RangeError(`FoodDefinition has no move reward: ${String(foodDefinition.id)}.`);
  return moveReward.moveId;
};

const getPlayerBattleParty = (saveData: PlayerSaveData) => {
  const ownedFoodsById = new Map(saveData.ownedFoods.map((food) => [food.instanceId, food]));
  return saveData.partyInstanceIds.map((instanceId) => {
    const foodInstance = ownedFoodsById.get(instanceId);
    if (!foodInstance) throw new RangeError(`Party FoodInstance not found in save data: ${String(instanceId)}.`);
    return foodInstance;
  });
};

const createEnemyInput = (
  foodDefinition: Pick<FoodMasterSkeleton, "id" | "levelRewards">,
  instanceId: string,
  experience: number,
  battleRole: Parameters<typeof getEnemyFormalSkillLoadout>[0]["battleRole"] = "normal",
): BattleEnemyInput => ({
  instanceId: foodInstanceId(instanceId),
  foodId: foodDefinition.id,
  experience,
  inheritedStatBonuses: zeroStats(),
  knownMoveIds: [getFirstMoveId(foodDefinition)],
  equippedSkillIds: getEnemyFormalSkillLoadout({
    battleRole,
    foodId: foodDefinition.id,
  }),
});

const createBattleStateFromBattleDefinition = (
  saveData: PlayerSaveData,
  battleDefinition: BattleDefinition,
): BattleState => {
  const initialBattleState = createBattleState({
    battleId: createBrowserId(`battle_${battleDefinition.encounterId}_${battleDefinition.returnContext.enemySymbolId}`),
    battleType: battleDefinition.battleStateType,
    firstSide: "player",
    playerParty: getPlayerBattleParty(saveData),
    enemyParty: battleDefinition.enemyParty,
    foodDefinitions: foodCatalog,
    moveDefinitions: sampleMoveDefinitions,
    experienceTables,
    growthCurves,
  });
  return { ...beginPlayerCommandSelection(initialBattleState), logs: [{ type: "battle-start" }, { type: "turn-start", turnNumber: 1 }] };
};

const createBattleStateFromExplorationBattle = (
  saveData: PlayerSaveData,
  battleDefinition: ReturnType<typeof createExplorationBattleStartDefinition>,
): BattleState => {
  const initialBattleState = createBattleState({
    battleId: createBrowserId(`battle_exploration_${battleDefinition.eventId}`),
    battleType: battleDefinition.battleStateType,
    firstSide: "player",
    playerParty: getPlayerBattleParty(saveData),
    enemyParty: battleDefinition.enemyParty,
    foodDefinitions: foodCatalog,
    moveDefinitions: sampleMoveDefinitions,
    experienceTables,
    growthCurves,
  });
  return { ...beginPlayerCommandSelection(initialBattleState), logs: [{ type: "battle-start" }, { type: "turn-start", turnNumber: 1 }] };
};

const isStageCleared = (stage: DungeonStageDefinition, progress: RecipeMapProgress) => progress.clearedStageIds.includes(stage.id);

const isStageUnlocked = (dungeon: DungeonDefinition, stage: DungeonStageDefinition, progress: RecipeMapProgress) => {
  const stageIndex = dungeon.stages.findIndex((candidate) => candidate.id === stage.id);
  if (stageIndex < 0) return false;
  if (stageIndex === 0) return true;
  return progress.clearedStageIds.includes(dungeon.stages[stageIndex - 1].id);
};

const getCompletionMessage = (result: BattleCompletionResult | null) => {
  if (!result) return null;
  if (result.outcome === "victory") return "バトルに勝利しました！";
  if (result.outcome === "defeat") return "バトルに敗北しました。";
  return "こうさんして戻りました。";
};

const hasAnyFoodLeveledUp = (before: PlayerSaveData | null, after: PlayerSaveData) => {
  if (!before) return false;
  const previousLevels = new Map(before.ownedFoods.map((food) => [food.instanceId, food.level]));
  return after.ownedFoods.some((food) => {
    const previousLevel = previousLevels.get(food.instanceId);
    return previousLevel !== undefined && food.level > previousLevel;
  });
};

const foodTownInitialPosition = [0, 0, 4.8] as const;

const isFinitePositionTuple = (position: readonly [number, number, number] | undefined): position is readonly [number, number, number] =>
  position !== undefined && position.length === 3 && position.every((coordinate) => Number.isFinite(coordinate));

const createPositionRecord = (position: readonly [number, number, number]): NonNullable<SavedWorldLocation["position"]> => ({
  x: position[0],
  y: position[1],
  z: position[2],
});

const createPositionTuple = (
  position: SavedWorldLocation["position"] | undefined,
  fallback: readonly [number, number, number],
): readonly [number, number, number] =>
  position && Number.isFinite(position.x) && Number.isFinite(position.y) && Number.isFinite(position.z)
    ? [position.x, position.y, position.z]
    : fallback;

const getSakuraRoadMapById = (mapId: string | undefined) =>
  SAKURA_ROAD_DEFINITION.maps.find((map) => map.id === mapId) ?? SAKURA_ROAD_DEFINITION.maps.find((map) => map.id === SAKURA_ROAD_DEFINITION.initialMapId) ?? SAKURA_ROAD_DEFINITION.maps[0];

const getSakuraStageMapById = (mapId: string | undefined) =>
  SAKURA_STAGE_DEFINITION.maps.find((map) => map.id === mapId) ?? SAKURA_STAGE_DEFINITION.maps.find((map) => map.id === SAKURA_STAGE_DEFINITION.initialMapId) ?? SAKURA_STAGE_DEFINITION.maps[0];

const resolveSakuraStageInitialPlayerPosition = ({
  fallback,
  mapId,
  position,
  spawnId,
}: {
  fallback: readonly [number, number, number];
  mapId: string;
  position?: readonly [number, number, number];
  spawnId?: string;
}): readonly [number, number, number] => {
  if (isSakuraStage2DMapId(mapId)) {
    return resolveSakuraStage2DPlayerPosition({ mapId, position, spawnId }) ?? fallback;
  }
  return isFinitePositionTuple(position) ? position : fallback;
};

const getSavedWorldLocationLabel = (location: SavedWorldLocation) => {
  if (location.destination === "food-town") return "フードタウン";
  if (location.destination === "recipe-map") return "レシピマップ";
  if (location.destination === "sakura-road") return getSakuraRoadMapById(location.mapId).displayName;
  if (location.destination === "sakura-stage") return getSakuraStageMapById(location.mapId).displayName;
  return "フードタウン";
};

const isMenuKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

export default function Home() {
  const [gameView, setGameView] = useState<GameView>({ type: "title" });
  const [battleResultAudio, setBattleResultAudio] = useState<{ battleKey: string; cue: BattleSeCue } | null>(null);
  const [recipeMapProgress, setRecipeMapProgress] = useState<RecipeMapProgress>(createInitialRecipeMapProgress);
  const [recipeMapCurrentNodeId, setRecipeMapCurrentNodeId] = useState<RecipeMapNodeId>("food-town");
  const [saveAvailability, setSaveAvailability] = useState<SaveAvailability>("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapMessage, setMapMessage] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentMenuTab, setCurrentMenuTab] = useState<MenuTabId>("formation");
  const [selectedFacilityId, setSelectedFacilityId] = useState<FoodTownFacilityId>("hero_home");
  const [openedFacilityId, setOpenedFacilityId] = useState<FoodTownFacilityId | null>(null);
  const [isFoodTownExitChoiceOpen, setIsFoodTownExitChoiceOpen] = useState(false);
  const [sakuraRoadBossEvent, setSakuraRoadBossEvent] = useState<SakuraRoadBossEventState | null>(null);
  const [draftPartyInstanceIds, setDraftPartyInstanceIds] = useState<FoodInstanceId[]>([]);
  const [partyFormationCursorIndex, setPartyFormationCursorIndex] = useState(0);
  const [partyFormationError, setPartyFormationError] = useState<string | null>(null);
  const [foodListCursorIndex, setFoodListCursorIndex] = useState(0);
  const [selectedFoodListInstanceId, setSelectedFoodListInstanceId] = useState<FoodInstanceId | null>(null);
  const [selectedSkillFoodInstanceId, setSelectedSkillFoodInstanceId] = useState<FoodInstanceId | null>(null);
  const [isFoodDetailOpen, setIsFoodDetailOpen] = useState(false);
  const [encyclopediaCursorIndex, setEncyclopediaCursorIndex] = useState(0);
  const [selectedEncyclopediaFoodId, setSelectedEncyclopediaFoodId] = useState<FoodId | null>(null);
  const [isEncyclopediaDetailOpen, setIsEncyclopediaDetailOpen] = useState(false);
  const [isMiracleCookingOpen, setIsMiracleCookingOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isReturningFromStageClear, setIsReturningFromStageClear] = useState(false);
  const [activeSaveData, setActiveSaveData] = useState<PlayerSaveData | null>(null);
  const [manualSaveStatus, setManualSaveStatus] = useState<ManualSaveStatus>("idle");
  const [manualSaveMessage, setManualSaveMessage] = useState<string | null>(null);
  const [foodTownStoryProgress, setFoodTownStoryProgress] = useState<FoodTownStoryProgress>("talk-to-mother");
  const [storyObjectiveOverride, setStoryObjectiveOverride] = useState<string | null>(null);
  const [hasStartedFirstExploration, setHasStartedFirstExploration] = useState(false);
  const [activeFoodTownStoryEventId, setActiveFoodTownStoryEventId] = useState<FoodTownStoryEventId | null>(null);
  const [tutorialQueue, setTutorialQueue] = useState<TutorialId[]>([]);
  const [activeOpeningPresentationId, setActiveOpeningPresentationId] = useState<OpeningPresentationId | null>(null);
  const [activeAreaIntroAreaId, setActiveAreaIntroAreaId] = useState<AreaIntroAreaId | null>(null);
  const [isSacredTreeRevivalPresentationActive, setIsSacredTreeRevivalPresentationActive] = useState(false);
  const [foodTownSceneInitialPosition, setFoodTownSceneInitialPosition] = useState<readonly [number, number, number]>(foodTownInitialPosition);
  const foodTownPositionRef = useRef<readonly [number, number, number]>(foodTownInitialPosition);
  const sakuraRoadLocationRef = useRef<{ mapId: string; playerPosition: readonly [number, number, number] } | null>(null);
  const sakuraStageSnapshotRef = useRef<SavedStageExplorationState | null>(null);
  const [sakuraStageCurrentMapId, setSakuraStageCurrentMapId] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    queueMicrotask(() => {
      if (isCancelled) return;
      try {
        const hasSaveData = hasLoadablePlayerSave({ storage: localStorageAdapter });
        setSaveAvailability(hasSaveData ? "available" : "missing");
      } catch {
        setSaveAvailability("error");
        setErrorMessage("セーブデータを確認できませんでした。");
      }
    });
    return () => { isCancelled = true; };
  }, []);

  const activePartyFoods = useMemo(() => (activeSaveData ? getPlayerBattleParty(activeSaveData) : []), [activeSaveData]);
  const selectedFacility = foodTownFacilities.find((facility) => facility.id === selectedFacilityId) ?? foodTownFacilities[0];
  const activeStageClearResult = gameView.type === "sakura-stage" ? gameView.returnState?.stageClearResult ?? null : null;
  const sakuraTownStoryProgress = useMemo(() => getSakuraTownStoryProgress(activeSaveData), [activeSaveData]);
  const sakuraTownStoryObjective = useMemo(
    () => getSakuraTownStoryObjective(sakuraTownStoryProgress, activeSaveData),
    [activeSaveData, sakuraTownStoryProgress],
  );
  const completedSakuraTownStoryEventIds = useMemo(() => getCompletedSakuraTownStoryEventIds(activeSaveData), [activeSaveData]);
  const completedSakuraTownStoryFlagIds = useMemo(
    () => getCompletedSakuraTownStoryFlagIds(activeSaveData),
    [activeSaveData],
  );

  const queueTutorialIfNeeded = useCallback((tutorialId: TutorialId, saveData: PlayerSaveData | null = activeSaveData) => {
    if (!saveData || isTutorialCompleted(saveData, tutorialId)) return;
    setTutorialQueue((current) => current.includes(tutorialId) ? current : [...current, tutorialId]);
  }, [activeSaveData]);

  const saveTutorialCompletion = useCallback((tutorialId: TutorialId) => {
    if (tutorialId === "first-battle") {
      setTutorialQueue((current) => current.filter((id) => id !== tutorialId));
      return;
    }

    if (!activeSaveData) {
      setTutorialQueue((current) => current.filter((id) => id !== tutorialId));
      return;
    }

    const nextSaveData = completeTutorial({ saveData: activeSaveData, tutorialId });
    const savedSaveData =
      nextSaveData === activeSaveData
        ? activeSaveData
        : savePlayerSaveData({
            saveData: nextSaveData,
            updatedAt: new Date().toISOString(),
            storage: localStorageAdapter,
          });
    setActiveSaveData(savedSaveData);
    setRecipeMapProgress(savedSaveData.recipeMapProgress);
    setSaveAvailability("available");
    setTutorialQueue((current) => current.filter((id) => id !== tutorialId));
  }, [activeSaveData]);

  const queueAreaIntroIfNeeded = useCallback((areaId: AreaIntroAreaId, saveData: PlayerSaveData | null = activeSaveData) => {
    if (!saveData || isAreaIntroCompleted(saveData, areaId)) return;
    setActiveAreaIntroAreaId((current) => current ?? areaId);
  }, [activeSaveData]);

  const saveAreaIntroCompletion = useCallback((areaId: AreaIntroAreaId) => {
    if (!activeSaveData) {
      setActiveAreaIntroAreaId(null);
      return;
    }
    const nextSaveData = completeAreaIntroPresentation({ areaId, saveData: activeSaveData });
    const savedSaveData =
      nextSaveData === activeSaveData
        ? activeSaveData
        : savePlayerSaveData({
            saveData: nextSaveData,
            updatedAt: new Date().toISOString(),
            storage: localStorageAdapter,
          });
    setActiveSaveData(savedSaveData);
    setRecipeMapProgress(savedSaveData.recipeMapProgress);
    setSaveAvailability("available");
    setActiveAreaIntroAreaId(null);
  }, [activeSaveData]);

  const saveOpeningCompletion = useCallback((openingId: OpeningPresentationId) => {
    if (!activeSaveData) {
      setActiveOpeningPresentationId(null);
      return;
    }
    const nextSaveData = completeOpeningPresentation({ openingId, saveData: activeSaveData });
    const savedSaveData =
      nextSaveData === activeSaveData
        ? activeSaveData
        : savePlayerSaveData({
            saveData: nextSaveData,
            updatedAt: new Date().toISOString(),
            storage: localStorageAdapter,
          });
    setActiveSaveData(savedSaveData);
    setRecipeMapProgress(savedSaveData.recipeMapProgress);
    setSaveAvailability("available");
    setActiveOpeningPresentationId(null);
  }, [activeSaveData]);

  useEffect(() => {
    if (!activeSaveData || activeOpeningPresentationId !== null || activeAreaIntroAreaId !== null || activeFoodTownStoryEventId !== null) return;
    const areaId =
      gameView.type === "food-town"
        ? "food-town"
        : gameView.type === "sakura-road"
          ? "sakura-road"
          : gameView.type === "sakura-stage"
            ? "sakura-town"
            : null;
    if (!areaId) return;
    queueMicrotask(() => queueAreaIntroIfNeeded(areaId, activeSaveData));
  }, [activeAreaIntroAreaId, activeFoodTownStoryEventId, activeOpeningPresentationId, activeSaveData, gameView.type, queueAreaIntroIfNeeded]);

  const pendingAreaIntroAreaId: AreaIntroAreaId | null =
    activeSaveData && activeOpeningPresentationId === null && activeFoodTownStoryEventId === null
      ? gameView.type === "food-town"
        ? isAreaIntroCompleted(activeSaveData, "food-town")
          ? null
          : "food-town"
        : gameView.type === "sakura-road"
          ? isAreaIntroCompleted(activeSaveData, "sakura-road")
            ? null
            : "sakura-road"
          : gameView.type === "sakura-stage"
            ? isAreaIntroCompleted(activeSaveData, "sakura-town")
              ? null
              : "sakura-town"
            : null
      : null;
  const visibleAreaIntroAreaId = activeAreaIntroAreaId ?? pendingAreaIntroAreaId;

  const recipeMapSnapshot = useMemo(
    () =>
      createRecipeMapSnapshot({
        canDepartFoodTown: canLeaveFoodTownForSakura(foodTownStoryProgress),
        currentNodeId: recipeMapCurrentNodeId,
        progress: recipeMapProgress,
      }),
    [foodTownStoryProgress, recipeMapCurrentNodeId, recipeMapProgress],
  );
  const canOpenMenu =
    activeStageClearResult === null &&
    activeOpeningPresentationId === null &&
    visibleAreaIntroAreaId === null &&
    !isSacredTreeRevivalPresentationActive &&
    activeFoodTownStoryEventId === null &&
    !isFoodTownExitChoiceOpen &&
    sakuraRoadBossEvent === null &&
    !isMiracleCookingOpen &&
    (gameView.type === "food-town" ||
      gameView.type === "recipe-map" ||
      gameView.type === "sakura-road" ||
      gameView.type === "sakura-stage");
  const menuFormationOwnedFoods = useMemo<MenuFormationFoodViewModel[]>(() => {
    if (!activeSaveData) return [];
    return activeSaveData.ownedFoods.map((food, index) => {
      const definition = getFoodDefinition(food.foodId);
      return {
        instanceId: food.instanceId,
        name: resolveOwnedFoodDisplayName({
          foodDefinition: definition,
          foodInstance: food,
          modifierDefinitions: sampleModifierDefinitions,
        }),
        level: food.level,
        hp: food.stats.hp,
        sp: food.stats.sp,
        rank: getFoodRankLabel(definition.rank),
        system: getFoodSystemLabel(definition.system),
        isSelected: draftPartyInstanceIds.includes(food.instanceId),
        isCursor: partyFormationCursorIndex === index,
      };
    });
  }, [activeSaveData, draftPartyInstanceIds, partyFormationCursorIndex]);
  const menuFormationPartyFoods = useMemo(
    () =>
      draftPartyInstanceIds
        .map((instanceId) => menuFormationOwnedFoods.find((food) => food.instanceId === instanceId))
        .filter((food): food is MenuFormationFoodViewModel => food !== undefined),
    [draftPartyInstanceIds, menuFormationOwnedFoods],
  );

  const resetPartyFormationDraft = useCallback((saveData: PlayerSaveData) => {
    setDraftPartyInstanceIds([...saveData.partyInstanceIds]);
    setPartyFormationCursorIndex(0);
    setPartyFormationError(null);
  }, []);

  const handleMenuConfirm = useCallback(() => {
    setCurrentMenuTab((current) => current);
  }, []);

  const restoreGameViewFromSaveData = (saveData: PlayerSaveData): GameView => {
    const location = saveData.currentWorldLocation;

    if (location.destination === "recipe-map") {
      setRecipeMapCurrentNodeId("food-town");
      return { type: "recipe-map" };
    }

    if (location.destination === "sakura-road") {
      const map = getSakuraRoadMapById(location.mapId);
      const playerPosition = createPositionTuple(location.position, map.playerSpawn);
      sakuraRoadLocationRef.current = { mapId: map.id, playerPosition };
      return { type: "sakura-road", returnState: { mapId: map.id, playerPosition } };
    }

    if (location.destination === "sakura-stage") {
      const savedStageState = saveData.stageExplorationStates.find((state) => state.stageId === SAKURA_STAGE_DEFINITION.id) ?? null;
      const map = getSakuraStageMapById(savedStageState?.currentMapId ?? location.mapId);
      const playerPosition = resolveSakuraStageInitialPlayerPosition({
        fallback: map.playerSpawn,
        mapId: map.id,
        position: isFinitePositionTuple(savedStageState?.playerPosition)
          ? savedStageState.playerPosition
          : createPositionTuple(location.position, map.playerSpawn),
        spawnId: "from-recipe-map",
      });
      const restoredStageSnapshot: SavedStageExplorationState = {
        stageId: SAKURA_STAGE_DEFINITION.id,
        currentMapId: map.id,
        playerPosition,
        defeatedEnemySymbolIds: savedStageState ? [...savedStageState.defeatedEnemySymbolIds] : [],
        openedChestIds: savedStageState ? [...savedStageState.openedChestIds] : [],
        sparringVictoryIds: savedStageState ? [...savedStageState.sparringVictoryIds] : [],
        defeatedBossGateIds: savedStageState ? [...savedStageState.defeatedBossGateIds] : [],
      };
      sakuraStageSnapshotRef.current = restoredStageSnapshot;
      setSakuraStageCurrentMapId(restoredStageSnapshot.currentMapId);
      setRecipeMapCurrentNodeId("sakura-town");
      return {
        type: "sakura-stage",
        returnState: {
          defeatedBossGateIds: restoredStageSnapshot.defeatedBossGateIds,
          defeatedEnemySymbolIds: restoredStageSnapshot.defeatedEnemySymbolIds,
          mapId: restoredStageSnapshot.currentMapId,
          openedChestIds: restoredStageSnapshot.openedChestIds,
          playerPosition: restoredStageSnapshot.playerPosition,
          sparringVictoryIds: restoredStageSnapshot.sparringVictoryIds,
        },
      };
    }

    foodTownPositionRef.current = createPositionTuple(location.position, foodTownInitialPosition);
    setFoodTownSceneInitialPosition(foodTownPositionRef.current);
    setRecipeMapCurrentNodeId("food-town");
    return { type: "food-town" };
  };

  const enterSavedGame = (saveData: PlayerSaveData, options: { isNewGame: boolean }) => {
    const nextFoodTownStoryProgress: FoodTownStoryProgress = saveData.foodTownStoryProgress;
    setActiveSaveData(saveData);
    setRecipeMapProgress(saveData.recipeMapProgress);
    setRecipeMapCurrentNodeId("food-town");
    setFoodTownStoryProgress(nextFoodTownStoryProgress);
    setStoryObjectiveOverride(null);
    setHasStartedFirstExploration(isTutorialCompleted(saveData, "first-battle"));
    setActiveFoodTownStoryEventId(null);
    setTutorialQueue([]);
    setActiveOpeningPresentationId(null);
    setActiveAreaIntroAreaId(null);
    setIsSacredTreeRevivalPresentationActive(false);
    resetPartyFormationDraft(saveData);
    setSelectedSkillFoodInstanceId(saveData.ownedFoods[0]?.instanceId ?? null);
    setSelectedFacilityId("hero_home");
    setOpenedFacilityId(null);
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setManualSaveStatus("idle");
    setManualSaveMessage(null);
    if (options.isNewGame) {
      foodTownPositionRef.current = FOOD_TOWN_STORY_START_POSITION;
      setFoodTownSceneInitialPosition(FOOD_TOWN_STORY_START_POSITION);
      setOpenedFacilityId("hero_home");
      setActiveOpeningPresentationId(
        isOpeningPresentationCompleted(saveData, CHAPTER1_OPENING_PRESENTATION_ID)
          ? null
          : CHAPTER1_OPENING_PRESENTATION_ID,
      );
      setGameView({ type: "food-town" });
      queueTutorialIfNeeded("basic-movement", saveData);
      return;
    }

    setGameView(restoreGameViewFromSaveData(saveData));
  };

  const createInitialSaveInput = () => {
    const createdAt = new Date().toISOString();
    return {
      saveId: saveId(createBrowserId("save")),
      heroName: defaultHeroName,
      createdAt,
      heroInstanceId: foodInstanceId(createBrowserId("food_instance_hero")),
    };
  };

  const handleStartNewGame = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setIsMenuOpen(false);
    setErrorMessage(null);
    try {
      removePlayerSaveData({ storage: localStorageAdapter });
      const saveData = startNewPlayerSave({
        storage: localStorageAdapter,
        createInitialSaveInput,
      });
      setSaveAvailability("available");
      enterSavedGame(saveData, { isNewGame: true });
    } catch {
      setSaveAvailability("error");
      setErrorMessage("新しい冒険を始められませんでした。");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleContinueGame = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setIsMenuOpen(false);
    setErrorMessage(null);
    try {
      const saveData = continuePlayerSave({ storage: localStorageAdapter });
      if (saveData === null) {
        setSaveAvailability("missing");
        setErrorMessage("つづきから始められるセーブデータがありません。");
        return;
      }
      setSaveAvailability("available");
      enterSavedGame(saveData, { isNewGame: false });
    } catch {
      setSaveAvailability("error");
      setErrorMessage("セーブデータを読み込めませんでした。");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteSaveData = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      removePlayerSaveData({ storage: localStorageAdapter });
      setActiveSaveData(null);
      setSaveAvailability("missing");
      setGameView({ type: "title" });
    } catch {
      setSaveAvailability("error");
      setErrorMessage("セーブデータを削除できませんでした。");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTogglePartyFormationFood = useCallback((instanceId: FoodInstanceId) => {
    if (!activeSaveData) return;
    if (!activeSaveData.ownedFoods.some((food) => food.instanceId === instanceId)) return;
    setPartyFormationError(null);
    setDraftPartyInstanceIds((current) => {
      if (current.includes(instanceId)) return current.filter((selectedId) => selectedId !== instanceId);
      if (current.length >= 3) {
        setPartyFormationError("パーティは最大3体です。");
        return current;
      }
      return [...current, instanceId];
    });
  }, [activeSaveData]);

  const handleSavePartyFormation = useCallback(() => {
    if (!activeSaveData || isProcessing) return;
    setIsProcessing(true);
    try {
      const nextSaveData = applyPartyFormationToPlayerSaveData({ saveData: activeSaveData, partyInstanceIds: draftPartyInstanceIds });
      const savedSaveData = savePlayerSaveData({ saveData: nextSaveData, updatedAt: new Date().toISOString(), storage: localStorageAdapter });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setDraftPartyInstanceIds([...savedSaveData.partyInstanceIds]);
      setPartyFormationError(null);
      setMapMessage("パーティ編成を保存しました。");
    } catch {
      setPartyFormationError("パーティは1〜3体で編成してください。");
    } finally {
      setIsProcessing(false);
    }
  }, [activeSaveData, draftPartyInstanceIds, isProcessing]);

  const saveSkillEquipmentChange = useCallback((updateFood: (food: PlayerSaveData["ownedFoods"][number]) => PlayerSaveData["ownedFoods"][number]) => {
    if (!activeSaveData || isProcessing) return;
    setIsProcessing(true);
    try {
      const nextSaveData: PlayerSaveData = {
        ...activeSaveData,
        ownedFoods: activeSaveData.ownedFoods.map((food) =>
          food.instanceId === selectedSkillFoodInstanceId ? updateFood(food) : food,
        ),
      };
      const savedSaveData = savePlayerSaveData({
        saveData: nextSaveData,
        updatedAt: new Date().toISOString(),
        storage: localStorageAdapter,
      });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setMapMessage("スキル装備を保存しました。");
    } catch {
      setMapMessage("スキル装備を保存できませんでした。");
    } finally {
      setIsProcessing(false);
    }
  }, [activeSaveData, isProcessing, selectedSkillFoodInstanceId]);

  const handleEquipSkill = useCallback((skillId: SkillId, slotIndex: number) => {
    saveSkillEquipmentChange((food) => ({
      ...food,
      equippedSkillIds: equipSkillInSlot({
        currentEquippedSkillIds: food.equippedSkillIds,
        knownSkillIds: getKnownSkillIds(food),
        skillId,
        slotIndex,
      }),
    }));
  }, [saveSkillEquipmentChange]);

  const handleUnequipSkill = useCallback((skillId: SkillId) => {
    saveSkillEquipmentChange((food) => ({
      ...food,
      equippedSkillIds: unequipSkill({
        currentEquippedSkillIds: food.equippedSkillIds,
        skillId,
      }),
    }));
  }, [saveSkillEquipmentChange]);

  const menuFormationData = useMemo<MenuFormationPageData | undefined>(() => {
    if (!activeSaveData) return undefined;
    return {
      partyFoods: menuFormationPartyFoods,
      ownedFoods: menuFormationOwnedFoods,
      errorMessage: partyFormationError,
      isProcessing,
      onSave: handleSavePartyFormation,
      onSelectFood: handleTogglePartyFormationFood,
      onSetCursorIndex: setPartyFormationCursorIndex,
    };
  }, [
    activeSaveData,
    handleSavePartyFormation,
    handleTogglePartyFormationFood,
    isProcessing,
    menuFormationOwnedFoods,
    menuFormationPartyFoods,
    partyFormationError,
  ]);

  const handleOpenFoodDetail = useCallback((instanceId: FoodInstanceId) => {
    if (!activeSaveData?.ownedFoods.some((food) => food.instanceId === instanceId)) return;
    setSelectedFoodListInstanceId(instanceId);
    setIsFoodDetailOpen(true);
  }, [activeSaveData]);

  const handleRenameOwnedFood = useCallback((instanceId: FoodInstanceId, nickname: string) => {
    if (!activeSaveData || isProcessing) return;
    const normalizedNickname = normalizeFoodNickname(nickname);
    const nextSaveData: PlayerSaveData = {
      ...activeSaveData,
      ownedFoods: activeSaveData.ownedFoods.map((food) =>
        food.instanceId === instanceId
          ? normalizedNickname
            ? { ...food, nickname: normalizedNickname }
            : { ...food, nickname: undefined }
          : food,
      ),
    };
    const savedSaveData = savePlayerSaveData({
      saveData: nextSaveData,
      updatedAt: new Date().toISOString(),
      storage: localStorageAdapter,
    });
    setActiveSaveData(savedSaveData);
    setRecipeMapProgress(savedSaveData.recipeMapProgress);
    setMapMessage("フードの名前を保存しました。");
  }, [activeSaveData, isProcessing]);

  const handleSelectMenuTab = useCallback(
    (tabId: MenuTabId) => {
      setCurrentMenuTab(tabId);
      if (tabId === "formation" && activeSaveData) resetPartyFormationDraft(activeSaveData);
      if (tabId === "formation") queueTutorialIfNeeded("formation");
      if (tabId === "save") queueTutorialIfNeeded("save");
      if (tabId === "foods") {
        setFoodListCursorIndex(0);
        setSelectedFoodListInstanceId(null);
        setIsFoodDetailOpen(false);
      }
      if (tabId === "encyclopedia") {
        setEncyclopediaCursorIndex(0);
        setSelectedEncyclopediaFoodId(null);
        setIsEncyclopediaDetailOpen(false);
      }
    },
    [activeSaveData, queueTutorialIfNeeded, resetPartyFormationDraft],
  );

  const handleOpenPartyFormationFromCooking = useCallback(() => {
    setIsMiracleCookingOpen(false);
    setCurrentMenuTab("formation");
    if (activeSaveData) resetPartyFormationDraft(activeSaveData);
    setIsMenuOpen(true);
    queueTutorialIfNeeded("formation");
  }, [activeSaveData, queueTutorialIfNeeded, resetPartyFormationDraft]);

  const createCurrentWorldLocation = useCallback((): SavedWorldLocation | null => {
    if (gameView.type === "food-town") {
      return {
        destination: "food-town",
        position: createPositionRecord(foodTownPositionRef.current),
      };
    }

    if (gameView.type === "recipe-map") {
      return { destination: "recipe-map" };
    }

    if (gameView.type === "sakura-road") {
      const currentLocation = sakuraRoadLocationRef.current;
      const mapId = currentLocation?.mapId ?? gameView.returnState?.mapId ?? SAKURA_ROAD_DEFINITION.initialMapId;
      const map = getSakuraRoadMapById(mapId);
      const playerPosition = currentLocation?.playerPosition ?? gameView.returnState?.playerPosition ?? map.playerSpawn;
      return {
        destination: "sakura-road",
        mapId: map.id,
        position: createPositionRecord(playerPosition),
      };
    }

    if (gameView.type === "sakura-stage") {
      const snapshot = sakuraStageSnapshotRef.current;
      const mapId = snapshot?.currentMapId ?? gameView.returnState?.mapId ?? SAKURA_STAGE_DEFINITION.initialMapId;
      const map = getSakuraStageMapById(mapId);
      const playerPosition = resolveSakuraStageInitialPlayerPosition({
        fallback: map.playerSpawn,
        mapId: map.id,
        position: snapshot?.playerPosition ?? gameView.returnState?.playerPosition,
        spawnId: "from-recipe-map",
      });
      return {
        destination: "sakura-stage",
        stageId: SAKURA_STAGE_DEFINITION.id,
        mapId: map.id,
        position: createPositionRecord(playerPosition),
      };
    }

    return null;
  }, [gameView]);

  const getCurrentMenuLocationLabel = useCallback(() => {
    if (gameView.type === "food-town") return getSavedWorldLocationLabel({ destination: "food-town" });
    if (gameView.type === "recipe-map") return getSavedWorldLocationLabel({ destination: "recipe-map" });
    if (gameView.type === "sakura-road") {
      return getSavedWorldLocationLabel({ destination: "sakura-road", mapId: gameView.returnState?.mapId });
    }
    if (gameView.type === "sakura-stage") {
      return getSavedWorldLocationLabel({ destination: "sakura-stage", mapId: gameView.returnState?.mapId });
    }
    return "セーブ不可";
  }, [gameView]);

  const handleManualSave = useCallback(() => {
    if (!activeSaveData || manualSaveStatus === "saving" || !canOpenMenu) return;

    const worldLocation = createCurrentWorldLocation();
    if (!worldLocation) {
      setManualSaveStatus("error");
      setManualSaveMessage("今はセーブできません。");
      return;
    }

    setManualSaveStatus("saving");
    setManualSaveMessage(null);
    try {
      const saveSnapshot = createSaveSnapshot({
        saveData: activeSaveData,
        worldLocation,
        stageExplorationState: gameView.type === "sakura-stage" ? sakuraStageSnapshotRef.current : null,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: saveSnapshot,
        updatedAt: new Date().toISOString(),
        storage: localStorageAdapter,
      });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setSaveAvailability("available");
      setManualSaveStatus("success");
      setManualSaveMessage("冒険の記録を料理本に書き込みました。");
    } catch {
      setManualSaveStatus("error");
      setManualSaveMessage("セーブに失敗しました。もう一度試してください。");
    }
  }, [activeSaveData, canOpenMenu, createCurrentWorldLocation, gameView.type, manualSaveStatus]);

  const menuSaveData = useMemo<MenuSavePageData | undefined>(() => {
    if (!activeSaveData) return undefined;

    const canSave = canOpenMenu && manualSaveStatus !== "saving";
    return {
      canSave,
      isProcessing: manualSaveStatus === "saving",
      locationLabel: getCurrentMenuLocationLabel(),
      message: manualSaveMessage,
      status: manualSaveStatus,
      unavailableReason: canSave ? null : "今はセーブできません。",
      onSave: handleManualSave,
    };
  }, [activeSaveData, canOpenMenu, getCurrentMenuLocationLabel, handleManualSave, manualSaveMessage, manualSaveStatus]);

  const menuFoodListData = useMemo<MenuFoodListPageData | undefined>(() => {
    if (!activeSaveData) return undefined;
    const ownedFoodViewModel = createOwnedFoodListViewModel({
      ownedFoods: activeSaveData.ownedFoods,
      partyInstanceIds: activeSaveData.partyInstanceIds,
      heroInstanceId: activeSaveData.heroInstanceId,
      foodDefinitions: foodCatalog,
      moveDefinitions: sampleMoveDefinitions,
      modifierDefinitions: sampleModifierDefinitions,
      experienceTables,
      growthCurves,
      selectedFoodInstanceId: selectedFoodListInstanceId,
      cursorIndex: foodListCursorIndex,
    });
    return {
      ...ownedFoodViewModel,
      isDetailOpen: isFoodDetailOpen,
      onCloseDetail: () => setIsFoodDetailOpen(false),
      onOpenDetail: handleOpenFoodDetail,
      onRenameFood: handleRenameOwnedFood,
      onSetCursorIndex: setFoodListCursorIndex,
    };
  }, [activeSaveData, foodListCursorIndex, handleOpenFoodDetail, handleRenameOwnedFood, isFoodDetailOpen, selectedFoodListInstanceId]);

  const handleOpenEncyclopediaDetail = useCallback((foodIdValue: FoodId) => {
    if (!foodCatalog.some((foodDefinition) => foodDefinition.id === foodIdValue)) return;
    setSelectedEncyclopediaFoodId(foodIdValue);
    setIsEncyclopediaDetailOpen(true);
  }, []);

  const menuEncyclopediaData = useMemo<MenuEncyclopediaPageData | undefined>(() => {
    if (!activeSaveData) return undefined;
    const encyclopediaViewModel = createEncyclopediaPageViewModel({
      foodDefinitions: foodCatalog,
      discoveredFoodIds: activeSaveData.discoveredFoodIds,
      selectedFoodId: isEncyclopediaDetailOpen ? selectedEncyclopediaFoodId : null,
      cursorIndex: encyclopediaCursorIndex,
      moveDefinitions: sampleMoveDefinitions,
      modifierDefinitions: sampleModifierDefinitions,
    });
    return {
      ...encyclopediaViewModel,
      isDetailOpen: isEncyclopediaDetailOpen,
      onCloseDetail: () => setIsEncyclopediaDetailOpen(false),
      onOpenDetail: handleOpenEncyclopediaDetail,
      onSetCursorIndex: setEncyclopediaCursorIndex,
    };
  }, [
    activeSaveData,
    encyclopediaCursorIndex,
    handleOpenEncyclopediaDetail,
    isEncyclopediaDetailOpen,
    selectedEncyclopediaFoodId,
  ]);

  const menuSkillEquipmentData = useMemo<MenuSkillEquipmentPageData | undefined>(() => {
    if (!activeSaveData) return undefined;
    const foods = activeSaveData.ownedFoods.map((food) => {
      const definition = getFoodDefinition(food.foodId);
      return {
        instanceId: food.instanceId,
        displayName: resolveOwnedFoodDisplayName({
          foodDefinition: definition,
          foodInstance: food,
          modifierDefinitions: sampleModifierDefinitions,
        }),
        foodName: definition.name,
        level: food.level,
        isParty: activeSaveData.partyInstanceIds.includes(food.instanceId),
      };
    });
    const selectedFood =
      activeSaveData.ownedFoods.find((food) => food.instanceId === selectedSkillFoodInstanceId) ??
      activeSaveData.ownedFoods[0] ??
      null;
    const selectedDefinition = selectedFood ? getFoodDefinition(selectedFood.foodId) : null;
    return {
      foods,
      selectedFood,
      selectedFoodName: selectedFood
        ? selectedDefinition
          ? resolveOwnedFoodDisplayName({
              foodDefinition: selectedDefinition,
              foodInstance: selectedFood,
              modifierDefinitions: sampleModifierDefinitions,
            })
          : String(selectedFood.foodId)
        : "",
      isProcessing,
      onSelectFood: setSelectedSkillFoodInstanceId,
      onEquipSkill: handleEquipSkill,
      onUnequipSkill: handleUnequipSkill,
    };
  }, [activeSaveData, handleEquipSkill, handleUnequipSkill, isProcessing, selectedSkillFoodInstanceId]);

  useEffect(() => {
    const handleMenuKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isMenuKeyboardInputTarget(event.target)) return;
      const key = event.key;
      const normalizedKey = key.toLowerCase();
      const isToggleKey = key === "Escape" || normalizedKey === "m";

      if (!isMenuOpen) {
        if (key === "Escape" && gameView.type === "food-town" && isMiracleCookingOpen) {
          event.preventDefault();
          setIsMiracleCookingOpen(false);
          return;
        }

        if (isToggleKey && canOpenMenu) {
          event.preventDefault();
          if (currentMenuTab === "formation" && activeSaveData) resetPartyFormationDraft(activeSaveData);
          setIsMenuOpen(true);
          queueTutorialIfNeeded("menu");
          if (currentMenuTab === "formation") queueTutorialIfNeeded("formation");
        }
        return;
      }

      if (key === "Escape" && currentMenuTab === "foods" && isFoodDetailOpen) {
        event.preventDefault();
        setIsFoodDetailOpen(false);
        return;
      }

      if (key === "Escape" && currentMenuTab === "encyclopedia" && isEncyclopediaDetailOpen) {
        event.preventDefault();
        setIsEncyclopediaDetailOpen(false);
        return;
      }

      if (isToggleKey) {
        event.preventDefault();
        setIsMenuOpen(false);
        return;
      }

      if (currentMenuTab === "foods" && activeSaveData) {
        const ownedFoodCount = activeSaveData.ownedFoods.length;
        if (key === "ArrowUp" || key === "ArrowLeft" || normalizedKey === "w" || normalizedKey === "a") {
          event.preventDefault();
          setFoodListCursorIndex((current) => Math.max(0, current - 1));
          return;
        }
        if (key === "ArrowDown" || key === "ArrowRight" || normalizedKey === "s" || normalizedKey === "d") {
          event.preventDefault();
          setFoodListCursorIndex((current) => Math.min(Math.max(ownedFoodCount - 1, 0), current + 1));
          return;
        }
        if (key === "Enter" || key === " " || key === "Spacebar") {
          event.preventDefault();
          const targetFood = activeSaveData.ownedFoods[foodListCursorIndex];
          if (targetFood) handleOpenFoodDetail(targetFood.instanceId);
          return;
        }
      }

      if (currentMenuTab === "encyclopedia" && activeSaveData) {
        const encyclopediaFoodCount = foodCatalog.length;
        if (key === "ArrowUp" || key === "ArrowLeft" || normalizedKey === "w" || normalizedKey === "a") {
          event.preventDefault();
          setEncyclopediaCursorIndex((current) => Math.max(0, current - 1));
          return;
        }
        if (key === "ArrowDown" || key === "ArrowRight" || normalizedKey === "s" || normalizedKey === "d") {
          event.preventDefault();
          setEncyclopediaCursorIndex((current) => Math.min(Math.max(encyclopediaFoodCount - 1, 0), current + 1));
          return;
        }
        if (key === "Enter" || key === " " || key === "Spacebar") {
          event.preventDefault();
          const targetFood = menuEncyclopediaData?.foods[encyclopediaCursorIndex];
          if (targetFood) handleOpenEncyclopediaDetail(targetFood.foodId);
          return;
        }
      }

      if (currentMenuTab === "formation" && activeSaveData) {
        const ownedFoodCount = activeSaveData.ownedFoods.length;
        if (key === "ArrowUp" || key === "ArrowLeft" || normalizedKey === "w" || normalizedKey === "a") {
          event.preventDefault();
          setPartyFormationCursorIndex((current) => Math.max(0, current - 1));
          return;
        }
        if (key === "ArrowDown" || key === "ArrowRight" || normalizedKey === "s" || normalizedKey === "d") {
          event.preventDefault();
          setPartyFormationCursorIndex((current) => Math.min(Math.max(ownedFoodCount - 1, 0), current + 1));
          return;
        }
        if (key === "Enter" || key === " " || key === "Spacebar") {
          event.preventDefault();
          const targetFood = activeSaveData.ownedFoods[partyFormationCursorIndex];
          if (targetFood) handleTogglePartyFormationFood(targetFood.instanceId);
          return;
        }
      }

      if (key === "ArrowLeft" || key === "ArrowUp") {
        event.preventDefault();
        setCurrentMenuTab((current) => getNextMenuTabId(current, -1));
        return;
      }
      if (key === "ArrowRight" || key === "ArrowDown") {
        event.preventDefault();
        setCurrentMenuTab((current) => getNextMenuTabId(current, 1));
        return;
      }
      if (key === "Enter" || key === " " || key === "Spacebar") {
        event.preventDefault();
        handleMenuConfirm();
      }
    };

    window.addEventListener("keydown", handleMenuKeyDown);
    return () => window.removeEventListener("keydown", handleMenuKeyDown);
  }, [
    activeSaveData,
    canOpenMenu,
    currentMenuTab,
    foodListCursorIndex,
    encyclopediaCursorIndex,
    handleOpenEncyclopediaDetail,
    handleOpenFoodDetail,
    handleMenuConfirm,
    handleTogglePartyFormationFood,
    isMenuOpen,
    isMiracleCookingOpen,
    isFoodDetailOpen,
    isEncyclopediaDetailOpen,
    menuEncyclopediaData,
    foodTownStoryProgress,
    gameView.type,
    openedFacilityId,
    partyFormationCursorIndex,
    queueTutorialIfNeeded,
    resetPartyFormationDraft,
  ]);

  const handleCloseMiracleCooking = useCallback(() => {
    setIsMiracleCookingOpen(false);
  }, []);

  const handleCompleteMiracleCooking = useCallback((nextPlayerSaveData: PlayerSaveData) => {
    const savedSaveData = savePlayerSaveData({
      saveData: nextPlayerSaveData,
      updatedAt: new Date().toISOString(),
      storage: localStorageAdapter,
    });
    setActiveSaveData(savedSaveData);
    setRecipeMapProgress(savedSaveData.recipeMapProgress);
    setSaveAvailability("available");
  }, []);

  const handleStartExploration = useCallback((areaId: ExplorationAreaId) => {
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    const runKind: ExplorationRunKind = hasStartedFirstExploration ? "normal" : "first";
    setGameView({ type: "exploration", areaId, runKind });
  }, [hasStartedFirstExploration]);

  const handleStartSakuraRoadFromExploration = useCallback(() => {
    const map = getSakuraRoadMapById(SAKURA_ROAD_DEFINITION.initialMapId);
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    setHasStartedFirstExploration(true);
    sakuraRoadLocationRef.current = { mapId: map.id, playerPosition: map.playerSpawn };
    setGameView({
      type: "sakura-road",
      returnState: {
        mapId: map.id,
        playerPosition: map.playerSpawn,
      },
    });
  }, []);

  const handleStartFoodTownReturnFromBranch = useCallback(() => {
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    setGameView({ type: "exploration", areaId: "exploration-area-1-return", runKind: "normal" });
  }, []);

  const handleStartSakuraTownRouteFromBranch = useCallback(() => {
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    setGameView({ type: "exploration", areaId: "exploration-area-2", runKind: "normal" });
  }, []);

  const handleReturnFoodTownFromExploration = useCallback(() => {
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    foodTownPositionRef.current = foodTownInitialPosition;
    setFoodTownSceneInitialPosition(foodTownInitialPosition);
    setGameView({ type: "food-town" });
  }, []);

  const handleShowSakuraBranch = useCallback(() => {
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    setRecipeMapCurrentNodeId("sakura-branch");
    setGameView({
      type: "exploration",
      areaId: "exploration-area-1",
      runKind: "normal",
      returnState: createSakuraBranchExplorationState(),
    });
  }, []);

  const handleCompleteExploration = useCallback((areaId?: ExplorationAreaId) => {
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    if (areaId === "exploration-area-1-return") {
      foodTownPositionRef.current = foodTownInitialPosition;
      setFoodTownSceneInitialPosition(foodTownInitialPosition);
      setGameView({ type: "food-town" });
      return;
    }
    if (areaId === "exploration-area-1") setRecipeMapCurrentNodeId("sakura-branch");
    if (areaId === "exploration-area-2") setRecipeMapCurrentNodeId("exploration-area-2");
    setGameView({ type: "recipe-map" });
  }, []);

  const handleCloseFoodTownStoryEvent = useCallback(() => {
    if (activeFoodTownStoryEventId === null) return;
    const closedEventId = activeFoodTownStoryEventId;
    const nextProgress = getNextFoodTownStoryProgressAfterEvent(foodTownStoryProgress, closedEventId);
    setFoodTownStoryProgress(nextProgress);
    if (activeSaveData) {
      const nextSaveData = applyFoodTownStoryProgressToSaveData({
        saveData: activeSaveData,
        progress: nextProgress,
      });
      const savedSaveData =
        nextSaveData === activeSaveData
          ? activeSaveData
          : savePlayerSaveData({
              saveData: nextSaveData,
              updatedAt: new Date().toISOString(),
              storage: localStorageAdapter,
            });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setSaveAvailability("available");
      if (closedEventId === "mayor-departure") queueTutorialIfNeeded("mayor-travel-preparation", savedSaveData);
    }
    setActiveFoodTownStoryEventId(null);

    if (closedEventId === "depart-for-sakura") {
      setIsFoodTownExitChoiceOpen(true);
    }
  }, [activeFoodTownStoryEventId, activeSaveData, foodTownStoryProgress, queueTutorialIfNeeded]);

  const handleNavigateWorldDestination = useCallback((destinationId: WorldDestinationId) => {
    if (destinationId === "recipe-map" && gameView.type === "sakura-road") {
      handleShowSakuraBranch();
      return;
    }
    if (destinationId === "recipe-map" && gameView.type === "sakura-stage") {
      setRecipeMapCurrentNodeId("sakura-town");
    }
    const route = getWorldSceneRoute(destinationId);
    setIsMiracleCookingOpen(false);
    if (destinationId === "food-town") {
      foodTownPositionRef.current = foodTownInitialPosition;
      setFoodTownSceneInitialPosition(foodTownInitialPosition);
    }
    if (destinationId === "sakura-road") {
      const map = getSakuraRoadMapById(SAKURA_ROAD_DEFINITION.initialMapId);
      sakuraRoadLocationRef.current = { mapId: map.id, playerPosition: map.playerSpawn };
    }
    if (destinationId === "sakura-stage") {
      const map = getSakuraStageMapById(SAKURA_STAGE_DEFINITION.initialMapId);
      setSakuraStageCurrentMapId(map.id);
      sakuraStageSnapshotRef.current = {
        stageId: SAKURA_STAGE_DEFINITION.id,
        currentMapId: map.id,
        playerPosition: map.playerSpawn,
        defeatedEnemySymbolIds: [],
        openedChestIds: [],
        sparringVictoryIds: [],
        defeatedBossGateIds: [],
      };
    }
    setGameView(route);
    setMapMessage(destinationId === "recipe-map" ? "レシピマップへ戻りました。" : null);
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
  }, [gameView.type, handleShowSakuraBranch]);

  const handleReturnFromStageClear = useCallback((result: StageClearResult) => {
    if (isReturningFromStageClear) return;
    setIsReturningFromStageClear(true);
    setIsMenuOpen(false);
    setOpenedFacilityId(null);
    setMapMessage(null);
    if (result.returnDestination === "food-town") {
      foodTownPositionRef.current = foodTownInitialPosition;
      setFoodTownSceneInitialPosition(foodTownInitialPosition);
    }
    setGameView(getWorldSceneRoute(result.returnDestination));
  }, [isReturningFromStageClear]);

  const handleDungeonBattleRequest = useCallback((request: Parameters<typeof createBattleSession>[0]) => {
    if (!activeSaveData) return;

    try {
      const battleDefinition = createBattleSession(request);
      setErrorMessage(null);
      setIsMenuOpen(false);
      setMapMessage(null);
      if (battleDefinition.battleEngine === "realtime") {
        setGameView({
          type: "battle",
          battleInput: {
            source: "dungeon-encounter",
            battleEngine: "realtime",
            battleDefinition,
            realtimeBattleInput: createRealtimeProductionBattleInputFromBattleDefinition({
              battleDefinition,
              battleId: createBrowserId(`realtime_${battleDefinition.encounterId}_${battleDefinition.returnContext.enemySymbolId}`),
              saveData: activeSaveData,
            }),
            rewardDefinition: battleDefinition.rewardDefinition,
          },
        });
        return;
      }
      const battleState = createBattleStateFromBattleDefinition(activeSaveData, battleDefinition);
      setGameView({
        type: "battle",
        battleInput: {
          source: "dungeon-encounter",
          battleEngine: "legacy",
          battleDefinition,
          battleState,
          rewardDefinition: battleDefinition.rewardDefinition,
        },
      });
    } catch {
      setErrorMessage("エンカウントバトルを開始できませんでした。");
    }
  }, [activeSaveData]);

  const handleDungeonRecipeRewardRequest = useCallback((recipeIds: readonly RecipeId[]) => {
    if (!activeSaveData) return null;

    try {
      const nextSaveData = applyRecipeRewardsToPlayerSaveData({
        saveData: activeSaveData,
        recipeIds,
        recipeDefinitions: sampleRecipeDefinitions,
      });
      const savedSaveData =
        nextSaveData === activeSaveData
          ? activeSaveData
          : savePlayerSaveData({
              saveData: nextSaveData,
              updatedAt: new Date().toISOString(),
              storage: localStorageAdapter,
            });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setSaveAvailability("available");
      setErrorMessage(null);
      if (nextSaveData === activeSaveData) return "宝箱は空っぽです。";
      return createRecipeRewardMessage(recipeIds, sampleRecipeDefinitions) ?? "宝箱は空っぽです。";
    } catch {
      setErrorMessage("レシピ報酬を保存できませんでした。");
      return null;
    }
  }, [activeSaveData]);

  const handleAdvanceSakuraRoadBossEvent = useCallback(() => {
    setSakuraRoadBossEvent((current) => {
      if (!current) return null;
      if (current.phase === "recognition") return current.recipeMessage ? { ...current, phase: "recipe" } : { ...current, phase: "send" };
      if (current.phase === "recipe") return { ...current, phase: "send" };
      return current;
    });
  }, []);

  const handleAcceptSakuraRoadBossEscort = useCallback(() => {
    setSakuraRoadBossEvent(null);
    setIsMenuOpen(false);
    setOpenedFacilityId(null);
    setMapMessage(null);
    foodTownPositionRef.current = foodTownInitialPosition;
    setFoodTownSceneInitialPosition(foodTownInitialPosition);
    setGameView({ type: "food-town" });
  }, []);

  const handleDeclineSakuraRoadBossEscort = useCallback(() => {
    setSakuraRoadBossEvent(null);
  }, []);

  const handleDebugGoFoodTown = useCallback(() => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setActiveFoodTownStoryEventId(null);
    setFoodTownStoryProgress("ready-to-depart");
    setMapMessage("フードタウンへ移動しました。");
    foodTownPositionRef.current = foodTownInitialPosition;
    setFoodTownSceneInitialPosition(foodTownInitialPosition);
    setGameView({ type: "food-town" });
  }, []);

  const handleDebugGoRecipeMap = useCallback(() => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setActiveFoodTownStoryEventId(null);
    setMapMessage("レシピマップへ移動しました。");
    setGameView({ type: "recipe-map" });
  }, []);

  const handleDebugGoSakuraRoadMap = useCallback((mapId: "sakura-road-1" | "sakura-road-2" | "sakura-road-3") => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setMapMessage(`サクラ街道 ${mapId.at(-1)}へ移動しました。`);
    sakuraRoadLocationRef.current = { mapId, playerPosition: [0, 0, 0] };
    setGameView({
      type: "sakura-road",
      returnState: {
        mapId,
        playerPosition: [0, 0, 0],
      },
    });
  }, []);

  const handleDebugGoSakuraStageMap = useCallback((mapId: string) => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setMapMessage(null);
    sakuraStageSnapshotRef.current = {
      stageId: SAKURA_STAGE_DEFINITION.id,
      currentMapId: mapId,
      playerPosition: [0, 0, 0],
      defeatedEnemySymbolIds: [],
      openedChestIds: [],
      sparringVictoryIds: [],
      defeatedBossGateIds: [],
    };
    setSakuraStageCurrentMapId(mapId);
    setGameView({
      type: "sakura-stage",
      returnState: {
        defeatedBossGateIds: [],
        defeatedEnemySymbolIds: [],
        mapId,
        openedChestIds: [],
        playerPosition: [0, 0, 0],
        sparringVictoryIds: [],
      },
    });
  }, []);

  const handleReturnToSakuraRoadFromStage = useCallback((returnState: StageSakuraRoadReturnState) => {
    setIsMenuOpen(false);
    setOpenedFacilityId(null);
    setMapMessage(null);
    sakuraRoadLocationRef.current = { mapId: returnState.mapId, playerPosition: returnState.playerPosition };
    setGameView({
      type: "sakura-road",
      returnState: {
        mapId: returnState.mapId,
        playerPosition: returnState.playerPosition,
      },
    });
  }, []);

  const handleDebugStartEncounter = useCallback((encounterId: "sakura-road-normal-1" | "sakura-road-normal-2" | "sakura-road-midboss-conveyor-sushi") => {
    handleDungeonBattleRequest(createDungeonBattleRequest({
      dungeonId: "sakura-road",
      encounterId,
      enemySymbolId: `debug-${encounterId}`,
      mapId: "sakura-road-1",
      playerPosition: [0, 0, 0],
    }));
  }, [handleDungeonBattleRequest]);

  const handleFoodTownFacilityInteract = useCallback((facilityId: string) => {
    const facility = foodTownFacilities.find((candidate) => candidate.id === facilityId);
    if (!facility) return;

    if (isFoodTownInteriorId(facility.id)) {
      setSelectedFacilityId(facility.id);
      setIsMiracleCookingOpen(false);
      setIsMenuOpen(false);
      setOpenedFacilityId(facility.id);
      return;
    }

    if (facility.id === "recipe_map_exit") {
      setOpenedFacilityId(null);
      setIsMiracleCookingOpen(false);
      setIsMenuOpen(false);
      if (canLeaveFoodTownForSakura(foodTownStoryProgress)) {
        setIsFoodTownExitChoiceOpen(true);
      } else {
        setActiveFoodTownStoryEventId("exit-locked");
      }
      return;
    }

    if (facility.id === "mayor_hidden_chest") {
      setOpenedFacilityId(null);
      setIsMiracleCookingOpen(false);
      setIsMenuOpen(false);
      if (!activeSaveData) return;

      const hiddenRecipeId = recipeId("recipe_food_jelly");
      const alreadyLearned = activeSaveData.learnedRecipeIds.includes(hiddenRecipeId);
      if (alreadyLearned) {
        setMapMessage("宝箱は空っぽです。");
        return;
      }

      try {
        const nextSaveData = applyRecipeRewardsToPlayerSaveData({
          saveData: activeSaveData,
          recipeIds: [hiddenRecipeId],
          recipeDefinitions: sampleRecipeDefinitions,
        });
        const savedSaveData = savePlayerSaveData({
          saveData: nextSaveData,
          updatedAt: new Date().toISOString(),
          storage: localStorageAdapter,
        });
        setActiveSaveData(savedSaveData);
        setRecipeMapProgress(savedSaveData.recipeMapProgress);
        setSaveAvailability("available");
        setMapMessage(createRecipeRewardMessage([hiddenRecipeId], sampleRecipeDefinitions));
      } catch {
        setErrorMessage("隠し宝箱のレシピ取得に失敗しました。");
      }
      return;
    }

    setSelectedFacilityId(facility.id);
    if (facility.id === "miracle_pot") {
      setOpenedFacilityId(null);
      setIsMenuOpen(false);
      setIsMiracleCookingOpen(true);
      return;
    }

    setIsMiracleCookingOpen(false);
    setOpenedFacilityId(facility.id);
  }, [activeSaveData, foodTownStoryProgress]);

  const handleFoodTownInteriorStoryEventComplete = useCallback((eventId: FoodTownStoryEventId) => {
    const nextProgress = getNextFoodTownStoryProgressAfterEvent(foodTownStoryProgress, eventId);
    setFoodTownStoryProgress(nextProgress);
    if (!activeSaveData) return;

    const nextSaveData = applyFoodTownStoryProgressToSaveData({
      saveData: activeSaveData,
      progress: nextProgress,
    });
    const savedSaveData =
      nextSaveData === activeSaveData
        ? activeSaveData
        : savePlayerSaveData({
            saveData: nextSaveData,
            updatedAt: new Date().toISOString(),
            storage: localStorageAdapter,
          });
    setActiveSaveData(savedSaveData);
    setRecipeMapProgress(savedSaveData.recipeMapProgress);
    setSaveAvailability("available");
    if (eventId === "mayor-departure") queueTutorialIfNeeded("mayor-travel-preparation", savedSaveData);
  }, [activeSaveData, foodTownStoryProgress, queueTutorialIfNeeded]);

  const handleCancelFoodTownExitChoice = useCallback(() => {
    setIsFoodTownExitChoiceOpen(false);
  }, []);

  const handleConfirmFoodTownExitChoice = useCallback(() => {
    setIsFoodTownExitChoiceOpen(false);
    handleStartExploration("exploration-area-1");
  }, [handleStartExploration]);

  const handleCloseFoodTownFacility = useCallback(() => {
    if (openedFacilityId === "hero_home" && foodTownStoryProgress === "talk-to-mother") {
      setActiveFoodTownStoryEventId("mother-intro");
      return;
    }
    setOpenedFacilityId(null);
  }, [foodTownStoryProgress, openedFacilityId]);

  const handleBackFromRecipeMap = useCallback(() => {
    setIsMenuOpen(false);
    setMapMessage(null);
    foodTownPositionRef.current = foodTownInitialPosition;
    setFoodTownSceneInitialPosition(foodTownInitialPosition);
    setRecipeMapCurrentNodeId("food-town");
    setGameView({ type: "food-town" });
  }, []);

  const handleEnterSakuraTownFromRecipeMap = useCallback(() => {
    const map = getSakuraStageMapById(SAKURA_STAGE_DEFINITION.initialMapId);
    const playerPosition = resolveSakuraStageInitialPlayerPosition({
      fallback: map.playerSpawn,
      mapId: map.id,
      spawnId: "from-recipe-map",
    });
    setIsMiracleCookingOpen(false);
    setIsMenuOpen(false);
    setMapMessage(null);
    sakuraStageSnapshotRef.current = {
      stageId: SAKURA_STAGE_DEFINITION.id,
      currentMapId: map.id,
      playerPosition,
      defeatedEnemySymbolIds: [],
      openedChestIds: [],
      sparringVictoryIds: [],
      defeatedBossGateIds: [],
    };
    setSakuraStageCurrentMapId(map.id);
    setGameView({
      type: "sakura-stage",
      returnState: {
        defeatedBossGateIds: [],
        defeatedEnemySymbolIds: [],
        mapId: map.id,
        openedChestIds: [],
        playerPosition,
        sparringVictoryIds: [],
      },
    });
  }, []);

  const handleSakuraTownStoryEventComplete = useCallback((eventId: string) => {
    if (!activeSaveData) return;

    try {
      const wasSacredTreeRevived = activeSaveData.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.sacredTreeRevived] === true;
      const nextSaveData = applySakuraTownStoryEvent({ saveData: activeSaveData, eventId });
      const savedSaveData = savePlayerSaveData({
        saveData: nextSaveData,
        updatedAt: new Date().toISOString(),
        storage: localStorageAdapter,
      });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setSaveAvailability("available");
      setMapMessage(getSakuraTownStoryObjective(getSakuraTownStoryProgress(savedSaveData), savedSaveData));
      if (
        eventId === "sakura-town-sacred-tree-offering" &&
        !wasSacredTreeRevived &&
        savedSaveData.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.sacredTreeRevived] === true
      ) {
        setIsSacredTreeRevivalPresentationActive(true);
      }
    } catch {
      setErrorMessage("サクラの町の進行を保存できませんでした。");
    }
  }, [activeSaveData]);

  const handleStartRecipeMapTravel = useCallback((request: RecipeMapTravelRequest) => {
    setIsMenuOpen(false);
    setMapMessage(null);
    if (request.destinationNodeId === "exploration-area-1") {
      setRecipeMapCurrentNodeId("exploration-area-1");
      handleStartExploration(request.destinationNodeId);
      return;
    }
    if (request.destinationNodeId === "exploration-area-2") {
      setRecipeMapCurrentNodeId("exploration-area-2");
      handleStartExploration(request.destinationNodeId);
      return;
    }
    if (request.destinationNodeId === "sakura-road") {
      setRecipeMapCurrentNodeId("sakura-road");
      handleStartSakuraRoadFromExploration();
      return;
    }
    if (request.destinationNodeId === "sakura-town") {
      setRecipeMapCurrentNodeId("sakura-town");
      handleEnterSakuraTownFromRecipeMap();
      return;
    }
    if (request.destinationNodeId === "port") {
      setRecipeMapCurrentNodeId("port");
      setMapMessage("港へ着きました。モッツァレラタウン地方への出発準備はまだこれからです。");
      setGameView({ type: "recipe-map" });
      return;
    }
    if (request.destinationNodeId === "food-town") {
      handleBackFromRecipeMap();
    }
  }, [handleBackFromRecipeMap, handleEnterSakuraTownFromRecipeMap, handleStartExploration, handleStartSakuraRoadFromExploration]);

  const handleMenuRecipeMapWarp = useCallback((destinationNodeId: RecipeMapNodeId) => {
    const destination = RECIPE_MAP_DEFINITION.nodes.find((node) => node.id === destinationNodeId);
    if (!destination) return;
    const destinationKind =
      destination.nodeType === "side-dungeon"
        ? "side-dungeon"
        : destination.nodeType === "town" || destination.nodeType === "port"
          ? "town-warp"
          : "exploration";
    handleStartRecipeMapTravel({
      fromNodeId: recipeMapCurrentNodeId,
      destinationNodeId,
      destinationKind,
    });
  }, [handleStartRecipeMapTravel, recipeMapCurrentNodeId]);

  const menuRecipeMapData = useMemo<MenuRecipeMapPageData | undefined>(() => {
    if (!activeSaveData) return undefined;
    return {
      progress: recipeMapSnapshot,
      onWarp: handleMenuRecipeMapWarp,
    };
  }, [activeSaveData, handleMenuRecipeMapWarp, recipeMapSnapshot]);

  const menuAdventureDiaryData = useMemo(
    () => activeSaveData ? createAdventureDiaryViewModel(activeSaveData) : undefined,
    [activeSaveData],
  );

  const handleExplorationBattleRequest = useCallback((request: ExplorationBattleRequest, returnState: ExplorationState) => {
    if (!activeSaveData) return;

    try {
      const battleDefinition = createExplorationBattleStartDefinition(request, {
        experienceTables,
        foodDefinitions: foodCatalog,
        idPrefix: createBrowserId(`exploration_${request.eventId}`),
        randomSource: () => Math.random(),
      });
      const battleState = createBattleStateFromExplorationBattle(activeSaveData, battleDefinition);
      setErrorMessage(null);
      setIsMenuOpen(false);
      setMapMessage(null);
      if (battleDefinition.eventId === "area1-tutorial-battle") queueTutorialIfNeeded("first-battle", activeSaveData);
      if (battleDefinition.battleStateType === "normal") {
        setGameView({
          type: "battle",
          battleInput: {
            source: "exploration",
            battleEngine: "realtime",
            battleDefinition,
            battleType: battleDefinition.battleType,
            eventId: battleDefinition.eventId,
            returnState,
            realtimeBattleInput: {
              battleId: createBrowserId(`realtime_exploration_${battleDefinition.eventId}`),
              battleType: battleDefinition.battleStateType,
              playerParty: getPlayerBattleParty(activeSaveData),
              enemyParty: battleDefinition.enemyParty,
            },
            rewardDefinition: battleDefinition.rewardDefinition,
          },
        });
        return;
      }
      setGameView({
        type: "battle",
        battleInput: {
          source: "exploration",
          battleEngine: "legacy",
          battleDefinition,
          battleType: battleDefinition.battleType,
          eventId: battleDefinition.eventId,
          returnState,
          battleState,
          rewardDefinition: battleDefinition.rewardDefinition,
        },
      });
    } catch {
      setErrorMessage("探索バトルを開始できませんでした。");
    }
  }, [activeSaveData, queueTutorialIfNeeded]);

  const handleExplorationCompanionJoinRequest = useCallback((request: ExplorationCompanionJoinRequest) => {
    if (!activeSaveData) return null;

    try {
      const createdAt = new Date().toISOString();
      const result = applyExplorationCompanionJoin({
        createdAt,
        foodDefinitions: foodCatalog,
        foodId: request.foodId,
        newFoodInstanceId: foodInstanceId(createBrowserId("food_instance_exploration_friend")),
        playerSaveData: activeSaveData,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: result.nextPlayerSaveData,
        updatedAt: createdAt,
        storage: localStorageAdapter,
      });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setSaveAvailability("available");
      setMapMessage(result.resultMessage);
      setErrorMessage(null);
      return result.resultMessage;
    } catch {
      setErrorMessage("仲間加入を保存できませんでした。");
      return null;
    }
  }, [activeSaveData]);

  const handleExplorationFeRewardRequest = useCallback((reward: NonNullable<ExplorationResolvedEventResult["feReward"]>) => {
    if (!activeSaveData) return null;

    try {
      const result = applyExplorationFeReward({
        amount: reward.amount,
        playerSaveData: activeSaveData,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: result.nextPlayerSaveData,
        updatedAt: new Date().toISOString(),
        storage: localStorageAdapter,
      });
      setActiveSaveData(savedSaveData);
      setRecipeMapProgress(savedSaveData.recipeMapProgress);
      setSaveAvailability("available");
      setMapMessage(result.resultMessage);
      setErrorMessage(null);
      return result.resultMessage;
    } catch {
      setErrorMessage("FE取得を保存できませんでした。");
      return null;
    }
  }, [activeSaveData]);

  const handleStartDungeonStage = (dungeon: DungeonDefinition, stage: DungeonStageDefinition) => {
    if (!activeSaveData || !isStageUnlocked(dungeon, stage, recipeMapProgress)) return;
    try {
      const enemyParty = stage.enemyFoodIds.map((enemyFoodId, index) =>
        createEnemyInput(
          getFoodDefinition(enemyFoodId),
          createBrowserId(`${stage.id}_enemy_${index + 1}`),
          stage.enemyExperience,
          stage.isBoss ? "boss" : "strong",
        ),
      );
      setErrorMessage(null);
      setMapMessage(null);
      setIsMenuOpen(false);
      setGameView({
        type: "battle",
        battleInput: {
          source: "dungeon-stage",
          battleEngine: "realtime",
          dungeonId: dungeon.id,
          stageId: stage.id,
          realtimeBattleInput: {
            battleId: createBrowserId(`realtime_${stage.id}`),
            battleType: stage.isBoss ? "boss" : "normal",
            playerParty: getPlayerBattleParty(activeSaveData),
            enemyParty,
          },
          rewardDefinition: stage.rewardDefinition,
        },
      });
    } catch {
      setErrorMessage("バトルを開始できませんでした。");
    }
  };

  const handleBattleComplete = (result: BattleCompletionResult) => {
    setIsMenuOpen(false);
    if (result.outcome === "victory" && hasAnyFoodLeveledUp(activeSaveData, result.savedPlayerSaveData)) {
      queueTutorialIfNeeded("first-level-up", result.savedPlayerSaveData);
    }
    setActiveSaveData(result.savedPlayerSaveData);
    setSaveAvailability("available");
    if (gameView.type !== "battle") {
      setGameView({ type: "recipe-map" });
      return;
    }
    if (gameView.battleInput.source === "exploration") {
      if (result.outcome === "victory") {
        const { battleDefinition, returnState } = gameView.battleInput;
        let savedSaveData = result.savedPlayerSaveData;

        setActiveSaveData(savedSaveData);
        setRecipeMapProgress(savedSaveData.recipeMapProgress);
        if (battleDefinition.eventId === "area1-tutorial-battle") {
          const tutorialSaveData = completeTutorial({
            saveData: completeTutorial({ saveData: savedSaveData, tutorialId: "first-battle" }),
            tutorialId: "first-recipe-guidance",
          });
          savedSaveData =
            tutorialSaveData === savedSaveData
              ? savedSaveData
              : savePlayerSaveData({
                  saveData: tutorialSaveData,
                  updatedAt: new Date().toISOString(),
                  storage: localStorageAdapter,
                });
          setActiveSaveData(savedSaveData);
          setRecipeMapProgress(savedSaveData.recipeMapProgress);
          setHasStartedFirstExploration(true);
          setTutorialQueue((current) => current.filter((id) => id !== "first-battle"));
          setStoryObjectiveOverride("調理窯で通常調理を行う");
          setMapMessage(tutorialRecipeMessage);
          foodTownPositionRef.current = foodTownInitialPosition;
          setFoodTownSceneInitialPosition(foodTownInitialPosition);
          setGameView({ type: "food-town" });
          return;
        }
        setMapMessage(null);
        setGameView({
          type: "exploration",
          areaId: returnState.areaId,
          runKind: returnState.runKind,
          returnState,
        });
        return;
      }

      // TODO: Replace this temporary defeat/surrender route with the formal exploration failure flow.
      setRecipeMapProgress(result.savedPlayerSaveData.recipeMapProgress);
      setMapMessage(getCompletionMessage(result));
      foodTownPositionRef.current = foodTownInitialPosition;
      setFoodTownSceneInitialPosition(foodTownInitialPosition);
      setGameView({ type: "food-town" });
      return;
    }
    if (gameView.battleInput.source === "dungeon-encounter") {
      const { battleDefinition } = gameView.battleInput;
      const { returnContext } = battleDefinition;
      let savedSaveData = result.savedPlayerSaveData;
      setMapMessage(getCompletionMessage(result));
      if (returnContext.returnScene === "stage") {
        const isPrinceRaFirstBattle =
          returnContext.stageId === SAKURA_STAGE_DEFINITION.id &&
          returnContext.battleSource === "sparring" &&
          returnContext.enemySymbolId === SAKURA_TOWN_PRINCE_RA_NPC_ID &&
          battleDefinition.encounterId === SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID;
        let initialDialogueId: string | undefined;
        if (isPrinceRaFirstBattle && (result.outcome === "victory" || result.outcome === "defeat" || result.outcome === "surrendered")) {
          try {
            const nextSaveData = applySakuraTownPrinceRaFirstMeetingComplete({ saveData: savedSaveData });
            savedSaveData =
              nextSaveData === savedSaveData
                ? savedSaveData
                : savePlayerSaveData({
                    saveData: nextSaveData,
                    updatedAt: new Date().toISOString(),
                    storage: localStorageAdapter,
                  });
            initialDialogueId =
              result.outcome === "victory"
                ? SAKURA_TOWN_PRINCE_RA_VICTORY_DIALOGUE_ID
                : SAKURA_TOWN_PRINCE_RA_DEFEAT_DIALOGUE_ID;
          } catch {
            setErrorMessage("ラー王子イベントを保存できませんでした。");
          }
        }
        if (result.outcome === "victory" && returnContext.stageId === SAKURA_STAGE_DEFINITION.id && returnContext.battleSource === "sparring") {
          try {
            const nextSaveData = applySakuraTownPremiumSushiVictory({
              saveData: savedSaveData,
              npcId: returnContext.enemySymbolId,
            });
            savedSaveData =
              nextSaveData === savedSaveData
                ? savedSaveData
                : savePlayerSaveData({
                    saveData: nextSaveData,
                    updatedAt: new Date().toISOString(),
                    storage: localStorageAdapter,
                  });
          } catch {
            setErrorMessage("サクラの町の勝負結果を保存できませんでした。");
          }
        }
        if (
          result.outcome === "victory" &&
          returnContext.stageId === SAKURA_STAGE_DEFINITION.id &&
          returnContext.battleSource === "boss-gate" &&
          returnContext.bossGateId === SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID &&
          battleDefinition.encounterId === SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID
        ) {
          try {
            const wasAlreadyDefeated = savedSaveData.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated] === true;
            const saveDataWithFlags = applySakuraTownPremiumSushiBossVictoryFlags({ saveData: savedSaveData });
            savedSaveData =
              saveDataWithFlags === savedSaveData
                ? savedSaveData
                : savePlayerSaveData({
                    saveData: saveDataWithFlags,
                    updatedAt: new Date().toISOString(),
                    storage: localStorageAdapter,
                  });
            if (!wasAlreadyDefeated) {
              setMapMessage(
                [
                  "モッツァレラタウン紹介状を受け取った！",
                  "レシピマップで港へ行けるようになった！",
                ].filter((line): line is string => line !== null).join("\n"),
              );
            }
          } catch {
            setErrorMessage("サクラの町の特上寿司報酬を保存できませんでした。");
          }
        }
        setActiveSaveData(savedSaveData);
        setRecipeMapProgress(savedSaveData.recipeMapProgress);
        const stageClearDefinition = returnContext.stageClearDefinitionId ? getSakuraStageClearDefinitionById(returnContext.stageClearDefinitionId) : null;
        const stageClearResult = stageClearDefinition
          ? createStageClearResult({
              battleCompletionResult: result,
              battleDefinition,
              stageClearDefinition,
            })
          : null;
        const defeatedEnemySymbolIds =
          result.outcome === "victory" && returnContext.battleSource === "enemy-symbol"
            ? Array.from(new Set([...returnContext.defeatedEnemySymbolIds, returnContext.enemySymbolId]))
            : returnContext.defeatedEnemySymbolIds;
        const sparringVictoryIds =
          result.outcome === "victory" && returnContext.battleSource === "sparring"
            ? Array.from(new Set([...returnContext.sparringVictoryIds, returnContext.enemySymbolId]))
            : returnContext.sparringVictoryIds;
        const defeatedBossGateIds =
          result.outcome === "victory" && returnContext.battleSource === "boss-gate"
            ? Array.from(new Set([...returnContext.defeatedBossGateIds, returnContext.bossGateId ?? returnContext.enemySymbolId]))
            : returnContext.defeatedBossGateIds;
        sakuraStageSnapshotRef.current = {
          stageId: returnContext.stageId,
          currentMapId: returnContext.mapId,
          playerPosition: returnContext.playerPosition,
          defeatedEnemySymbolIds,
          openedChestIds: returnContext.openedChestIds,
          sparringVictoryIds,
          defeatedBossGateIds,
        };
        setSakuraStageCurrentMapId(returnContext.mapId);
        setGameView({
          type: "sakura-stage",
          returnState: {
            defeatedBossGateIds,
            defeatedEnemySymbolIds,
            ignoredEnemySymbolId: returnContext.battleSource === "enemy-symbol" ? returnContext.enemySymbolId : undefined,
            initialDialogueId,
            mapId: returnContext.mapId,
            openedChestIds: returnContext.openedChestIds,
            playerPosition: returnContext.playerPosition,
            sparringVictoryIds,
            stageClearResult: stageClearResult ?? undefined,
          },
        });
        if (stageClearResult) setIsReturningFromStageClear(false);
        return;
      }
      if (
        result.outcome === "victory" &&
        returnContext.returnScene === "dungeon" &&
        battleDefinition.firstVictoryRecipeId &&
        returnContext.dungeonId === SAKURA_ROAD_DEFINITION.id
      ) {
        const savedSaveData = result.savedPlayerSaveData;
        setActiveSaveData(savedSaveData);
        setRecipeMapProgress(savedSaveData.recipeMapProgress);
        setSaveAvailability("available");
        sakuraRoadLocationRef.current = {
          mapId: returnContext.mapId,
          playerPosition: returnContext.playerPosition,
        };
        setMapMessage(null);
        setSakuraRoadBossEvent({ phase: "recognition", recipeMessage: null });
        setGameView({
          type: "sakura-road",
          returnState: {
            mapId: returnContext.mapId,
            playerPosition: returnContext.playerPosition,
          },
        });
        return;
      }
      sakuraRoadLocationRef.current = {
        mapId: returnContext.mapId,
        playerPosition: returnContext.playerPosition,
      };
      setGameView({
        type: "sakura-road",
        returnState: {
          defeatedEnemySymbolIds: result.outcome === "victory" ? [returnContext.enemySymbolId] : [],
          ignoredEnemySymbolId: result.outcome === "victory" ? undefined : returnContext.enemySymbolId,
          mapId: returnContext.mapId,
          playerPosition: returnContext.playerPosition,
        },
      });
      return;
    }

    const stageBattleInput = gameView.battleInput;
    if (stageBattleInput.source !== "dungeon-stage") {
      setGameView({ type: "recipe-map" });
      return;
    }

    const dungeon = getDungeonDefinition(stageBattleInput.dungeonId);
    const stage = dungeon.stages.find((candidate) => candidate.id === stageBattleInput.stageId);
    const isFinalStage = stage ? dungeon.stages[dungeon.stages.length - 1]?.id === stage.id : false;
    if (result.outcome === "victory" && stage) {
      let didSaveStageRewards = false;
      try {
        const nextRecipeMapProgress = applyDungeonStageClearToRecipeMapProgress({ progress: result.savedPlayerSaveData.recipeMapProgress, dungeon, clearedStageId: stage.id });
        const saveDataWithRecipeMapProgress = applyRecipeMapProgressToPlayerSaveData({ saveData: result.savedPlayerSaveData, recipeMapProgress: nextRecipeMapProgress });
        const savedSaveData = savePlayerSaveData({ saveData: saveDataWithRecipeMapProgress, updatedAt: new Date().toISOString(), storage: localStorageAdapter });
        setActiveSaveData(savedSaveData);
        setRecipeMapProgress(savedSaveData.recipeMapProgress);
        didSaveStageRewards = true;
      } catch {
        setRecipeMapProgress(result.savedPlayerSaveData.recipeMapProgress);
        setErrorMessage("マップ進行またはレシピ報酬を保存できませんでした。");
      }
      if (!didSaveStageRewards) {
        setMapMessage("マップ進行やレシピ報酬の保存に失敗しました。");
        setGameView({ type: "dungeon", dungeonId: dungeon.id });
        return;
      }
      setMapMessage(isFinalStage ? "サクラ街道をクリアしました。サクラの町が解放されました。" : `${stage.name}をクリアしました。次のステージが解放されました。`);
      setGameView(isFinalStage ? { type: "recipe-map" } : { type: "dungeon", dungeonId: dungeon.id });
      return;
    }
    setRecipeMapProgress(result.savedPlayerSaveData.recipeMapProgress);
    setMapMessage(getCompletionMessage(result));
    setGameView({ type: "dungeon", dungeonId: dungeon.id });
  };

  const resolveBattleVictoryRecipeRewards = useCallback(({
    saveData,
  }: {
    saveData: PlayerSaveData;
  }) => {
    if (gameView.type !== "battle") return { saveData };
    const battleInput = gameView.battleInput;

    if (battleInput.source === "exploration") {
      const explorationRewardResult = applyExplorationBattleVictoryRewards({
        saveData,
        recipeDropDefinitions: battleInput.battleDefinition.recipeDropDefinitions,
        recipeDefinitions: sampleRecipeDefinitions,
        randomSource: () => Math.random(),
      });
      const recipeRewards = createBattleResultRecipeRewards({
        learnedRecipeIds: saveData.learnedRecipeIds,
        recipeDefinitions: sampleRecipeDefinitions,
        recipeIds: explorationRewardResult.learnedRecipeIds,
      });
      return {
        saveData: explorationRewardResult.saveData,
        recipeRewards: recipeRewards.length > 0 ? recipeRewards : undefined,
      };
    }

    if (battleInput.source === "dungeon-stage") {
      const dungeon = getDungeonDefinition(battleInput.dungeonId);
      const stage = dungeon.stages.find((candidate) => candidate.id === battleInput.stageId);
      return applyBattleResultRecipeRewardsForPresentation({
        saveData,
        recipeIds: stage?.recipeRewardIds ?? [],
      });
    }

    const { battleDefinition } = battleInput;
    const { returnContext } = battleDefinition;
    const recipeIds: RecipeId[] = [];
    if (
      returnContext.returnScene === "dungeon" &&
      battleDefinition.firstVictoryRecipeId &&
      returnContext.dungeonId === SAKURA_ROAD_DEFINITION.id
    ) {
      recipeIds.push(recipeId(battleDefinition.firstVictoryRecipeId));
    }
    if (
      returnContext.returnScene === "stage" &&
      returnContext.stageId === SAKURA_STAGE_DEFINITION.id &&
      returnContext.battleSource === "boss-gate" &&
      returnContext.bossGateId === SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID &&
      battleDefinition.encounterId === SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID &&
      saveData.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated] !== true
    ) {
      recipeIds.push(SAKURA_TOWN_CHICKEN_RECIPE_ID);
    }
    return applyBattleResultRecipeRewardsForPresentation({ saveData, recipeIds });
  }, [gameView]);

  const worldDebugMenu = activeSaveData && activeStageClearResult === null && !isMiracleCookingOpen ? (
    <WorldDebugMenu
      onGoFoodTown={handleDebugGoFoodTown}
      onGoRecipeMap={handleDebugGoRecipeMap}
      onGoSakuraRoadMap={handleDebugGoSakuraRoadMap}
      onGoSakuraStageMap={handleDebugGoSakuraStageMap}
      sakuraStageMaps={SAKURA_STAGE_DEFINITION.maps.map((map) => ({ id: map.id, label: map.displayName }))}
      onStartEncounter={handleDebugStartEncounter}
    />
  ) : null;
  const activeBattleAudioKey = gameView.type === "battle"
    ? "battleEngine" in gameView.battleInput && gameView.battleInput.battleEngine === "realtime"
      ? gameView.battleInput.realtimeBattleInput.battleId
      : gameView.battleInput.battleState.battleId
    : null;
  const handleRealtimeBattleResultAudioCue = useCallback((cue: BattleSeCue) => {
    if (!activeBattleAudioKey) return;
    setBattleResultAudio({ battleKey: activeBattleAudioKey, cue });
  }, [activeBattleAudioKey]);
  const shouldStopBattleBgmForResult =
    gameView.type === "battle" &&
    activeBattleAudioKey !== null &&
    battleResultAudio?.battleKey === activeBattleAudioKey;
  const currentBgmId =
    activeOpeningPresentationId === null
      ? shouldStopBattleBgmForResult
        ? null
        : resolveBgmIdForGameState({
          gameView,
          isMiracleCookingOpen,
          sakuraStageMapId: sakuraStageCurrentMapId,
        })
      : getOpeningPresentationDefinition(activeOpeningPresentationId).audio.bgmId;
  const currentBgmFadeDurationMs = shouldStopBattleBgmForResult ? 220 : undefined;
  const persistentResultSePlayer = <BattleResultSePlayer cue={battleResultAudio?.cue ?? null} />;
  const mapMessageOverlay = mapMessage ? (
    <MapMessageOverlay message={mapMessage} onClose={() => setMapMessage(null)} />
  ) : null;
  const activeTutorialId =
    activeOpeningPresentationId === null &&
    activeFoodTownStoryEventId === null &&
    visibleAreaIntroAreaId === null &&
    !isSacredTreeRevivalPresentationActive
      ? tutorialQueue[0]
      : undefined;
  const tutorialOverlay = activeTutorialId ? (
    <TutorialOverlay
      key={activeTutorialId}
      pages={tutorialDefinitions[activeTutorialId]}
      onComplete={() => saveTutorialCompletion(activeTutorialId)}
    />
  ) : null;
  const areaIntroOverlay = visibleAreaIntroAreaId ? (
    <AreaIntroPresentation
      key={visibleAreaIntroAreaId}
      definition={getAreaIntroDefinition(visibleAreaIntroAreaId)}
      onComplete={() => saveAreaIntroCompletion(visibleAreaIntroAreaId)}
    />
  ) : null;
  const openingOverlay = activeOpeningPresentationId ? (
    <OpeningPresentation
      key={activeOpeningPresentationId}
      definition={getOpeningPresentationDefinition(activeOpeningPresentationId)}
      onComplete={() => saveOpeningCompletion(activeOpeningPresentationId)}
    />
  ) : null;
  const sacredTreeRevivalOverlay = isSacredTreeRevivalPresentationActive ? (
    <SacredTreeRevivalPresentation onComplete={() => setIsSacredTreeRevivalPresentationActive(false)} />
  ) : null;
  const isPresentationLocked = activeOpeningPresentationId !== null || visibleAreaIntroAreaId !== null || isSacredTreeRevivalPresentationActive;

  if (gameView.type === "battle" && activeSaveData) {
    if ("battleEngine" in gameView.battleInput && gameView.battleInput.battleEngine === "realtime") {
      return (
        <>
          <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
          {persistentResultSePlayer}
          <RealtimeEncounterBattleContainer
            key={gameView.battleInput.realtimeBattleInput.battleId}
            evolutionRules={sampleEvolutionRules}
            experienceTables={experienceTables}
            foodDefinitions={foodCatalog}
            initialPlayerSaveData={activeSaveData}
            input={gameView.battleInput.realtimeBattleInput}
            moveDefinitions={sampleMoveDefinitions}
            onBattleComplete={handleBattleComplete}
            onBattleResultAudioCue={handleRealtimeBattleResultAudioCue}
            resolveVictoryRecipeRewards={resolveBattleVictoryRecipeRewards}
            rewardDefinition={gameView.battleInput.rewardDefinition}
            storage={localStorageAdapter}
          />
          {openingOverlay}
          {areaIntroOverlay}
          {sacredTreeRevivalOverlay}
          {tutorialOverlay}
        </>
      );
    }
    return (
      <>
        <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
        {persistentResultSePlayer}
        <BattleContainer
          key={gameView.battleInput.battleState.battleId}
          evolutionRules={sampleEvolutionRules}
          experienceTables={experienceTables}
          foodDefinitions={foodCatalog}
          initialBattleState={gameView.battleInput.battleState}
          initialPlayerSaveData={activeSaveData}
          moveDefinitions={sampleMoveDefinitions}
          onBattleComplete={handleBattleComplete}
          resolveVictoryRecipeRewards={resolveBattleVictoryRecipeRewards}
          rewardDefinition={gameView.battleInput.rewardDefinition}
          storage={localStorageAdapter}
        />
        {openingOverlay}
        {areaIntroOverlay}
        {sacredTreeRevivalOverlay}
        {tutorialOverlay}
      </>
    );
  }

  if (gameView.type === "food-town" && activeSaveData) {
    return (
      <>
        <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
        {persistentResultSePlayer}
        <GameViewport>
          <FoodTownView
            activeSaveData={activeSaveData}
            isExitChoiceOpen={isFoodTownExitChoiceOpen}
            isMiracleCookingOpen={isMiracleCookingOpen}
            isPresentationLocked={isPresentationLocked}
            partyFoods={activePartyFoods}
            selectedFacility={selectedFacility}
            storyEvent={activeFoodTownStoryEventId ? getFoodTownStoryEvent(activeFoodTownStoryEventId) : null}
            storyObjective={storyObjectiveOverride ?? getFoodTownStoryObjective(foodTownStoryProgress)}
            storyProgress={foodTownStoryProgress}
            onInteractFacility={handleFoodTownFacilityInteract}
            isMenuOpen={isMenuOpen}
            openedFacilityId={openedFacilityId}
            initialPlayerPosition={foodTownSceneInitialPosition}
            onCloseFacility={handleCloseFoodTownFacility}
            onCancelExitChoice={handleCancelFoodTownExitChoice}
            onCloseStoryEvent={handleCloseFoodTownStoryEvent}
            onConfirmExitChoice={handleConfirmFoodTownExitChoice}
            onInteriorStoryEventComplete={handleFoodTownInteriorStoryEventComplete}
            onPlayerPositionChange={(position) => {
              foodTownPositionRef.current = position;
            }}
          />
          {isMiracleCookingOpen ? (
            <MiracleCookingContainer
              createNewFoodInstanceId={() => foodInstanceId(createBrowserId("food_instance_miracle"))}
              createTimestamp={() => new Date().toISOString()}
              isProcessing={isProcessing}
              onCancel={handleCloseMiracleCooking}
              onComplete={handleCompleteMiracleCooking}
              onMiracleCookingModeOpen={() => queueTutorialIfNeeded("miracle-cooking")}
              onNormalCookingModeOpen={() => queueTutorialIfNeeded("normal-cooking")}
              onOpenPartyFormation={handleOpenPartyFormationFromCooking}
              playerSaveData={activeSaveData}
            />
          ) : null}
          {mapMessageOverlay}
          {openingOverlay}
          {areaIntroOverlay}
          {sacredTreeRevivalOverlay}
          {tutorialOverlay}
          <MenuContainer currentTabId={currentMenuTab} adventureDiary={menuAdventureDiaryData} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} recipeMap={menuRecipeMapData} save={menuSaveData} skills={menuSkillEquipmentData} isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
          {worldDebugMenu}
        </GameViewport>
      </>
    );
  }

  if (gameView.type === "sakura-road" && activeSaveData) {
    return (
      <>
        <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
        {persistentResultSePlayer}
        <GameViewport>
          <SakuraRoadScene
            initialDefeatedEnemySymbolIds={gameView.returnState?.defeatedEnemySymbolIds}
            initialMapId={gameView.returnState?.mapId}
            initialIgnoredEnemySymbolId={gameView.returnState?.ignoredEnemySymbolId}
            initialPlayerPosition={gameView.returnState?.playerPosition}
            isInteractionLocked={isMenuOpen || sakuraRoadBossEvent !== null || isPresentationLocked}
            onBattleRequest={handleDungeonBattleRequest}
            onLocationChange={(mapId, playerPosition) => {
              sakuraRoadLocationRef.current = { mapId, playerPosition };
            }}
            onNavigate={handleNavigateWorldDestination}
            onRecipeRewardRequest={handleDungeonRecipeRewardRequest}
          />
          <MenuContainer currentTabId={currentMenuTab} adventureDiary={menuAdventureDiaryData} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} recipeMap={menuRecipeMapData} save={menuSaveData} skills={menuSkillEquipmentData} isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
          {sakuraRoadBossEvent ? (
            <SakuraRoadBossEventOverlay
              event={sakuraRoadBossEvent}
              onAcceptEscort={handleAcceptSakuraRoadBossEscort}
              onAdvance={handleAdvanceSakuraRoadBossEvent}
              onDeclineEscort={handleDeclineSakuraRoadBossEscort}
            />
          ) : null}
          {mapMessageOverlay}
          {openingOverlay}
          {areaIntroOverlay}
          {sacredTreeRevivalOverlay}
          {tutorialOverlay}
          {worldDebugMenu}
        </GameViewport>
      </>
    );
  }

  if (gameView.type === "sakura-stage" && activeSaveData) {
    const stageClearResult = gameView.returnState?.stageClearResult ?? null;
    const stageClearDefinition = stageClearResult ? getSakuraStageClearDefinitionById(stageClearResult.stageClearDefinitionId) : null;
    return (
      <>
        <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
        {persistentResultSePlayer}
        <GameViewport>
          <SakuraStageScene
            completedStoryFlagIds={completedSakuraTownStoryFlagIds}
            completedStoryEventIds={completedSakuraTownStoryEventIds}
            defeatedBossGateIds={gameView.returnState?.defeatedBossGateIds}
            defeatedEnemySymbolIds={gameView.returnState?.defeatedEnemySymbolIds}
            ignoredEnemySymbolId={gameView.returnState?.ignoredEnemySymbolId}
            initialDialogueId={gameView.returnState?.initialDialogueId}
            initialMapId={gameView.returnState?.mapId}
            initialPlayerPosition={gameView.returnState?.playerPosition}
            isInteractionLocked={isMenuOpen || stageClearResult !== null || isPresentationLocked}
            onBattleRequest={handleDungeonBattleRequest}
            onExplorationSnapshotChange={(snapshot) => {
              sakuraStageSnapshotRef.current = snapshot;
              setSakuraStageCurrentMapId(snapshot.currentMapId);
            }}
            onNavigateWorld={handleNavigateWorldDestination}
            onReturnToSakuraRoad={handleReturnToSakuraRoadFromStage}
            onStoryEventComplete={handleSakuraTownStoryEventComplete}
            openedChestIds={gameView.returnState?.openedChestIds}
            sparringVictoryIds={gameView.returnState?.sparringVictoryIds}
            storyObjective={sakuraTownStoryObjective ?? undefined}
            storyProgress={sakuraTownStoryProgress}
          />
          <MenuContainer currentTabId={currentMenuTab} adventureDiary={menuAdventureDiaryData} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} recipeMap={menuRecipeMapData} save={menuSaveData} skills={menuSkillEquipmentData} isOpen={stageClearResult === null && isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
          {stageClearResult && stageClearDefinition ? (
            <StageClearScreen
              definition={stageClearDefinition}
              isReturning={isReturningFromStageClear}
              result={stageClearResult}
              onReturn={() => handleReturnFromStageClear(stageClearResult)}
            />
          ) : null}
          {mapMessageOverlay}
          {openingOverlay}
          {areaIntroOverlay}
          {sacredTreeRevivalOverlay}
          {tutorialOverlay}
          {worldDebugMenu}
        </GameViewport>
      </>
    );
  }

  if ((gameView.type === "recipe-map" || gameView.type === "exploration" || gameView.type === "dungeon") && activeSaveData) {
    return (
      <>
        <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
        {persistentResultSePlayer}
        <GameViewport>
          {gameView.type === "exploration" ? (
            <ExplorationScene
              key={`${gameView.areaId}-${gameView.runKind}-${gameView.returnState?.currentStepIndex ?? 0}-${gameView.returnState?.phase ?? "start"}`}
              areaId={gameView.areaId}
              initialState={gameView.returnState}
              runKind={gameView.runKind}
              onBattleRequest={handleExplorationBattleRequest}
              onCompanionJoinRequest={handleExplorationCompanionJoinRequest}
              onComplete={handleCompleteExploration}
              onFeRewardRequest={handleExplorationFeRewardRequest}
              onReturnFoodTownRequest={handleReturnFoodTownFromExploration}
              onStartFoodTownReturnRequest={handleStartFoodTownReturnFromBranch}
              onStartSakuraRoadRequest={handleStartSakuraRoadFromExploration}
              onStartSakuraTownRouteRequest={handleStartSakuraTownRouteFromBranch}
            />
          ) : gameView.type === "dungeon" ? (
            <DungeonStagePanel dungeon={getDungeonDefinition(gameView.dungeonId)} progress={recipeMapProgress} onBackToMap={() => { setGameView({ type: "recipe-map" }); setMapMessage("レシピマップへ戻りました。"); }} onStartStage={handleStartDungeonStage} />
          ) : (
            <RecipeMapScene
              isInteractionLocked={isMenuOpen || isPresentationLocked}
              onBack={handleBackFromRecipeMap}
              onStartTravel={handleStartRecipeMapTravel}
              progress={recipeMapSnapshot}
            />
          )}
          {mapMessageOverlay}
          {openingOverlay}
          {areaIntroOverlay}
          {sacredTreeRevivalOverlay}
          {tutorialOverlay}
          <MenuContainer currentTabId={currentMenuTab} adventureDiary={menuAdventureDiaryData} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} recipeMap={menuRecipeMapData} save={menuSaveData} skills={menuSkillEquipmentData} isOpen={gameView.type === "recipe-map" && isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
          {worldDebugMenu}
        </GameViewport>
      </>
    );
  }

  return (
    <>
      <BgmController bgmId={currentBgmId} fadeDurationMs={currentBgmFadeDurationMs} />
      {persistentResultSePlayer}
      <TitleScene
        errorMessage={errorMessage}
        isProcessing={isProcessing}
        saveAvailability={saveAvailability}
        onContinue={handleContinueGame}
        onDeleteSave={handleDeleteSaveData}
        onStartNew={handleStartNewGame}
      />
    </>
  );
}

const SakuraRoadBossEventOverlay = ({
  event,
  onAcceptEscort,
  onAdvance,
  onDeclineEscort,
}: {
  event: SakuraRoadBossEventState;
  onAcceptEscort: () => void;
  onAdvance: () => void;
  onDeclineEscort: () => void;
}) => {
  if (event.phase === "recognition") {
    return <DialogueOverlay dialogue={sakuraRoadBossRecognitionDialogue} onComplete={onAdvance} />;
  }

  if (event.phase === "recipe") {
    return (
      <div className="absolute inset-0 z-50 grid place-items-center bg-[#2b1a10]/45 p-6 text-[#3b2414]">
        <div className="w-[min(36rem,94%)] rounded-[30px] border-[5px] border-[#6b4424] bg-[#fff4d4] p-6 text-center shadow-[0_10px_0_rgba(107,68,36,0.45)]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">レシピ</p>
          <p className="mt-4 whitespace-pre-line rounded-[18px] bg-[#fff9e6] p-5 text-lg font-black leading-8">
            {event.recipeMessage}
          </p>
          <button type="button" onClick={onAdvance} className="mt-5 min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-8 text-sm font-black shadow-[0_4px_0_#623716]">
            次へ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-[#2b1a10]/45 p-6 text-[#3b2414]">
      <div className="w-[min(36rem,94%)] rounded-[30px] border-[5px] border-[#6b4424] bg-[#fff4d4] p-6 text-center shadow-[0_10px_0_rgba(107,68,36,0.45)]">
        <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">回転寿司</p>
        <h2 className="mt-2 text-2xl font-black">フードタウンまで送っていこうか？</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={onAcceptEscort} className="min-h-12 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]">
            はい
          </button>
          <button type="button" onClick={onDeclineEscort} className="min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-5 text-sm font-black shadow-[0_4px_0_#623716]">
            いいえ
          </button>
        </div>
      </div>
    </div>
  );
};

const SacredTreeRevivalPresentation = ({ onComplete }: { onComplete: () => void }) => {
  useEffect(() => {
    const timerId = window.setTimeout(onComplete, 4200);
    return () => window.clearTimeout(timerId);
  }, [onComplete]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isMenuKeyboardInputTarget(event.target)) return;
      if (!["Enter", " ", "Spacebar", "e", "E", "Escape"].includes(event.key)) return;
      event.preventDefault();
      onComplete();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onComplete]);

  return (
    <div className="absolute inset-0 z-[165] overflow-hidden bg-[#130b16]/40" role="dialog" aria-label="御神木復活演出" onClick={onComplete}>
      <style>{`
        @keyframes sacred-tree-dim {
          0%, 100% { opacity: 0; }
          18%, 78% { opacity: 1; }
        }
        @keyframes sacred-tree-glow {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4); filter: blur(0.3rem); }
          34% { opacity: 0.95; transform: translate(-50%, -50%) scale(1.05); filter: blur(0.12rem); }
          70% { opacity: 0.85; transform: translate(-50%, -50%) scale(1.35); filter: blur(0.18rem); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(1.65); filter: blur(0.35rem); }
        }
        @keyframes sacred-tree-petal {
          0% { opacity: 0; transform: translate3d(0, 0, 0) rotate(0deg) scale(0.4); }
          18% { opacity: 1; }
          100% { opacity: 0; transform: translate3d(var(--petal-x), var(--petal-y), 0) rotate(210deg) scale(1); }
        }
        @keyframes sacred-tree-flash {
          0%, 62%, 100% { opacity: 0; }
          68% { opacity: 0.82; }
          76% { opacity: 0; }
        }
      `}</style>
      <div className="absolute inset-0 animate-[sacred-tree-dim_4.2s_ease-in-out_both] bg-[#110816]/38" />
      <div className="absolute left-1/2 top-[44%] h-[24rem] w-[24rem] rounded-full bg-[radial-gradient(circle,rgba(255,246,186,0.9)_0,rgba(255,186,219,0.52)_38%,rgba(255,186,219,0)_72%)] animate-[sacred-tree-glow_4.2s_ease-in-out_both]" />
      {Array.from({ length: 14 }).map((_, index) => (
        <span
          key={index}
          className="absolute left-1/2 top-[45%] h-3 w-2 rounded-full bg-[#ffd5e5] shadow-[0_0_0.8rem_rgba(255,223,238,0.8)] animate-[sacred-tree-petal_3.7s_ease-out_both]"
          style={{
            animationDelay: `${index * 90}ms`,
            "--petal-x": `${(index % 7 - 3) * 4.8}rem`,
            "--petal-y": `${-3 - (index % 5) * 2.1}rem`,
          } as CSSProperties}
        />
      ))}
      <div className="absolute inset-0 bg-[#fff7d0] animate-[sacred-tree-flash_4.2s_ease-in-out_both]" />
      <div className="absolute inset-x-0 bottom-[12%] mx-auto max-w-[34rem] px-6 text-center text-[#fff8dc] drop-shadow-[0_0.2rem_0_rgba(63,31,54,0.5)]">
        <p className="text-xs font-black tracking-[0.24em] text-[#ffd5e5]">SACRED TREE</p>
        <h2 className="mt-2 text-3xl font-black">御神木に光が戻った</h2>
      </div>
    </div>
  );
};

const MapMessageOverlay = ({ message, onClose }: { message: string; onClose: () => void }) => (
  <div className="absolute inset-x-4 top-4 z-[120] flex justify-center text-[#3b2414]">
    <div className="max-w-[min(42rem,94%)] rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4]/96 p-5 text-center shadow-[0_8px_0_rgba(107,68,36,0.42)]">
      <p className="whitespace-pre-line text-base font-black leading-7">{message}</p>
      <button
        type="button"
        onClick={onClose}
        className="mt-4 min-h-10 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
      >
        とじる
      </button>
    </div>
  </div>
);

const FoodTownView = ({
  activeSaveData,
  isExitChoiceOpen,
  isMenuOpen,
  isMiracleCookingOpen,
  isPresentationLocked,
  initialPlayerPosition,
  onCancelExitChoice,
  onCloseFacility,
  onConfirmExitChoice,
  onInteractFacility,
  onInteriorStoryEventComplete,
  onPlayerPositionChange,
  openedFacilityId,
  partyFoods,
  selectedFacility,
  storyEvent,
  storyObjective,
  storyProgress,
  onCloseStoryEvent,
}: {
  activeSaveData: PlayerSaveData;
  isExitChoiceOpen: boolean;
  isMenuOpen: boolean;
  isMiracleCookingOpen: boolean;
  isPresentationLocked: boolean;
  initialPlayerPosition: readonly [number, number, number];
  onCancelExitChoice: () => void;
  onCloseFacility: () => void;
  onCloseStoryEvent: () => void;
  onConfirmExitChoice: () => void;
  onInteractFacility: (facilityId: string) => void;
  onInteriorStoryEventComplete: (eventId: FoodTownStoryEventId) => void;
  onPlayerPositionChange: (position: readonly [number, number, number]) => void;
  openedFacilityId: FoodTownFacilityId | null;
  partyFoods: ReturnType<typeof getPlayerBattleParty>;
  selectedFacility: FoodTownFacilityDefinition;
  storyEvent: FoodTownStoryEventDefinition | null;
  storyObjective: string;
  storyProgress: FoodTownStoryProgress;
}) => {
  const openedIndoorFacilityId = openedFacilityId && isFoodTownInteriorId(openedFacilityId) ? openedFacilityId : null;
  const isFacilityPanelOpen = openedFacilityId !== null && openedIndoorFacilityId === null;

  return (
    <>
    <FoodTownScene
      facilities={foodTownFacilities}
      initialPlayerPosition={initialPlayerPosition}
      isInteractionLocked={isMenuOpen || openedFacilityId !== null || isMiracleCookingOpen || storyEvent !== null || isExitChoiceOpen || isPresentationLocked}
      onInteractFacility={onInteractFacility}
      onPlayerPositionChange={onPlayerPositionChange}
    />
    <div className="pointer-events-none absolute left-4 top-4 z-20 rounded-[18px] border-[3px] border-[#6b4424] bg-[#fff4d4]/90 px-4 py-3 text-[#3b2414] shadow-[0_5px_0_rgba(107,68,36,0.35)]">
      <p className="text-[11px] font-black tracking-[0.18em] text-[#90602d]">目的</p>
      <p className="mt-1 text-sm font-black">{storyObjective}</p>
    </div>
    {isFacilityPanelOpen ? (
      <aside className="absolute bottom-4 right-4 top-4 z-30 w-[min(28rem,calc(100%-2rem))] overflow-y-auto rounded-[28px] border-[4px] border-[#6b4424] bg-[#fff4d4]/95 p-5 text-[#3b2414] shadow-[0_8px_0_rgba(107,68,36,0.45)]">
        <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">施設</p>
        <h2 className="mt-1 text-2xl font-black text-[#563018]">{selectedFacility.name}</h2>
        <p className="mt-3 rounded-[18px] bg-[#fff9e6] p-4 text-sm font-bold leading-7">{selectedFacility.description}</p>
        {selectedFacility.id === "hero_home" ? <div className="mt-4 grid gap-3"><HeroHomePanel activeSaveData={activeSaveData} partyFoods={partyFoods} /></div> : null}
        {selectedFacility.id !== "hero_home" ? <p className="mt-4 rounded-[18px] border-2 border-dashed border-[#d0a263] bg-[#fff9e6] px-4 py-5 text-sm font-black text-[#7a4a25]">この施設はまだ準備中です。</p> : null}
      </aside>
    ) : null}
    {openedIndoorFacilityId ? (
      <FoodTownInteriorScene
        facilityId={openedIndoorFacilityId}
        isInteractionLocked={isMenuOpen || storyEvent !== null || isPresentationLocked}
        onExit={onCloseFacility}
        onStoryEventComplete={onInteriorStoryEventComplete}
        storyObjective={storyObjective}
        storyProgress={storyProgress}
      />
    ) : null}
    {isExitChoiceOpen ? (
      <div className="absolute inset-0 z-40 grid place-items-center bg-[#2b1a10]/45 p-6 text-[#3b2414]">
        <div className="w-[min(34rem,94%)] rounded-[30px] border-[5px] border-[#6b4424] bg-[#fff4d4] p-6 text-center shadow-[0_10px_0_rgba(107,68,36,0.45)]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">フードタウン出口</p>
          <h2 className="mt-2 text-2xl font-black">外へ出ますか？</h2>
          <p className="mt-3 rounded-[18px] bg-[#fff9e6] p-4 text-sm font-bold leading-7">
            サクラの町方面へ向かいますか？
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={onCancelExitChoice} className="min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-5 text-sm font-black shadow-[0_4px_0_#623716]">
              フードタウンへ戻る
            </button>
            <button type="button" onClick={onConfirmExitChoice} className="min-h-12 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]">
              サクラの町方面へ進む
            </button>
          </div>
        </div>
      </div>
    ) : null}
    {storyEvent ? <DialogueOverlay key={storyEvent.id} dialogue={storyEvent} onComplete={onCloseStoryEvent} /> : null}
    </>
  );
};

const HeroHomePanel = ({ activeSaveData, partyFoods }: { activeSaveData: PlayerSaveData; partyFoods: ReturnType<typeof getPlayerBattleParty> }) => (
  <>
    {partyFoods.map((food) => {
      const definition = getFoodDefinition(food.foodId);
      return <article key={food.instanceId} className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-bold"><h3 className="text-lg font-black">{food.isHero ? food.heroName : definition.name}</h3><dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1"><dt>種族</dt><dd>{definition.name}</dd><dt>Lv</dt><dd>{food.level}</dd><dt>経験値</dt><dd>{food.experience}</dd></dl></article>;
    })}
    <p className="rounded-[18px] border-2 border-[#d0a263] bg-[#f4dca8] px-4 py-3 text-sm font-black">現在FE: {activeSaveData.fe}</p>
    <p className="rounded-[18px] border-2 border-dashed border-[#d0a263] bg-[#fff9e6] px-4 py-3 text-sm font-black text-[#7a4a25]">パーティ変更はメニューの「編成」から行えます。</p>
  </>
);

const DungeonStagePanel = ({ dungeon, onBackToMap, onStartStage, progress }: { dungeon: DungeonDefinition; onBackToMap: () => void; onStartStage: (dungeon: DungeonDefinition, stage: DungeonStageDefinition) => void; progress: RecipeMapProgress }) => (
  <section className="rounded-[36px] border-[5px] border-[#6b4424] bg-[#fff4d4] p-5 shadow-[0_10px_0_#6b4424]"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="text-sm font-black tracking-[0.16em] text-[#90602d]">ダンジョン</p><h2 className="text-3xl font-black">{dungeon.name}</h2></div><button type="button" onClick={onBackToMap} className="rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-5 py-3 text-sm font-black shadow-[0_4px_0_#623716]">レシピマップへ戻る</button></div><ol className="mt-6 grid gap-4 md:grid-cols-3">{dungeon.stages.map((stage, index) => { const unlocked = isStageUnlocked(dungeon, stage, progress); const cleared = isStageCleared(stage, progress); return <li key={stage.id} className="rounded-[24px] border-[3px] border-[#d0a263] bg-[#fff9e6] p-4"><p className="text-sm font-black text-[#90602d]">{cleared ? "クリア済み" : unlocked ? "挑戦可能" : "未解放"}</p><h3 className="mt-1 text-xl font-black">{index + 1}. {stage.name}</h3><p className="mt-2 min-h-16 text-sm font-bold leading-6">{stage.description}</p><p className="mt-2 text-sm font-bold">レシピ報酬: {stage.recipeRewardIds.map((id) => getRecipeDefinition(id).resultFoodId).map((id) => getFoodDefinition(id).name).join(" / ")}</p><button type="button" disabled={!unlocked} onClick={() => onStartStage(dungeon, stage)} className="mt-4 min-h-11 w-full rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-base font-black text-[#fff4d4] disabled:opacity-60">{cleared ? "もう一度挑戦" : "挑戦する"}</button></li>; })}</ol></section>
);

