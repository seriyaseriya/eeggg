"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BattleContainer, type BattleCompletionResult } from "@/features/battle/components/BattleContainer";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import { beginPlayerCommandSelection } from "@/features/battle/logic/battleActionSelection";
import { createDungeonBattleRequest } from "@/features/battle/logic/battleNavigation";
import { createBattleSession, type BattleDefinition } from "@/features/battle/logic/battleSession";
import { createBattleState } from "@/features/battle/logic/createBattleState";
import type { BattleEnemyInput, BattleRewardDefinition, BattleState } from "@/features/battle/types";
import { MiracleCookingContainer } from "@/features/cooking/components/MiracleCookingContainer";
import { sampleEvolutionRules, sampleRecipeDefinitions } from "@/features/cooking/data/recipes";
import type { RecipeDefinition } from "@/features/cooking/types";
import { experienceTables } from "@/features/food/data/experienceTables";
import { foodCatalog } from "@/features/food/data/foods";
import { growthCurves } from "@/features/food/data/growthCurves";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import type { FoodMasterSkeleton, FoodStats } from "@/features/food/types";
import { FoodTownScene } from "@/features/food-town/components/FoodTownScene";
import { GameViewport } from "@/features/game-shell/components/GameViewport";
import { WorldDebugMenu } from "@/features/debug/components/WorldDebugMenu";
import {
  RecipeMapScene,
  RECIPE_MAP_LANDMARKS,
  type RecipeMapLandmarkId,
} from "@/features/recipe-map/components/RecipeMapScene";
import { SakuraRoadScene } from "@/features/sakura-road/components/SakuraRoadScene";
import { SAKURA_ROAD_DEFINITION } from "@/features/sakura-road/logic/sakuraRoadDefinition";
import { SakuraStageScene } from "@/features/sakura-stage/components/SakuraStageScene";
import { getSakuraStageClearDefinitionById } from "@/features/sakura-stage/logic/sakuraStageClearDefinition";
import { SAKURA_STAGE_DEFINITION } from "@/features/sakura-stage/logic/sakuraStageDefinition";
import type { StageSakuraRoadReturnState } from "@/features/stage/components/StageScene";
import { StageClearScreen } from "@/features/stage-clear/components/StageClearScreen";
import { createStageClearResult } from "@/features/stage-clear/logic/createStageClearResult";
import type { StageClearResult } from "@/features/stage-clear/logic/stageClearDefinition";
import { getWorldSceneRoute, type WorldDestinationId } from "@/features/world/logic/worldNavigation";
import {
  foodId,
  foodInstanceId,
  recipeId,
  saveId,
  type FoodId,
  type FoodInstanceId,
  type RecipeId,
} from "@/features/game/types/ids";
import { MenuContainer } from "@/features/menu/components/MenuContainer";
import type {
  MenuEncyclopediaDetailViewModel,
  MenuEncyclopediaItemViewModel,
  MenuEncyclopediaPageData,
  MenuFoodDetailViewModel,
  MenuFoodListItemViewModel,
  MenuFoodListPageData,
  MenuFormationFoodViewModel,
  MenuFormationPageData,
  MenuSavePageData,
} from "@/features/menu/components/MenuPage";
import { getNextMenuTabId, type MenuTabId } from "@/features/menu/components/MenuTabs";
import { applyPartyFormationToPlayerSaveData } from "@/features/save/logic/applyPartyFormationToSave";
import { applyRecipeRewardsToPlayerSaveData } from "@/features/save/logic/applyRecipeRewardsToSave";
import { createSaveSnapshot } from "@/features/save/logic/createSaveSnapshot";
import {
  applyDungeonStageClearToRecipeMapProgress,
  applyRecipeMapProgressToPlayerSaveData,
  createInitialRecipeMapProgress,
} from "@/features/save/logic/recipeMapProgress";
import type { PlayerSaveData, RecipeMapProgress, SavedStageExplorationState, SavedWorldLocation } from "@/features/save/types";
import { localStorageAdapter } from "@/features/save/storage/localStorageAdapter";
import { savePlayerSaveData } from "@/features/save/storage/playerSaveStorage";
import {
  continuePlayerSave,
  hasLoadablePlayerSave,
  startNewPlayerSave,
} from "@/features/save/storage/titleSaveActions";

type SaveAvailability = "checking" | "available" | "missing" | "error";
type ManualSaveStatus = "idle" | "saving" | "success" | "error";
type RecipeMapLocationId =
  | "food_town"
  | "sakura_road"
  | "sakura_town"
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
  dungeonId: DungeonId;
  stageId: string;
  battleState: BattleState;
  rewardDefinition: BattleRewardDefinition;
} | {
  source: "dungeon-encounter";
  battleDefinition: BattleDefinition;
  battleState: BattleState;
  rewardDefinition: BattleRewardDefinition;
};

type DungeonReturnState = {
  ignoredEnemySymbolId?: string;
  mapId: string;
  playerPosition: readonly [number, number, number];
};

type SakuraStageReturnState = {
  defeatedBossGateIds?: readonly string[];
  defeatedEnemySymbolIds?: readonly string[];
  ignoredEnemySymbolId?: string;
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

const foodTownFacilities = [
  { id: "mayor_house", name: "町長の家", description: "町長さんに町のことを聞けます。", position: { x: 0, z: -6.35 }, interactionRadius: 1.8, positionClassName: "left-[42%] top-[9%]", accent: "bg-[#d28d46]" },
  { id: "miracle_pot", name: "ミラクル調理釜", description: "親フードを選び、新しいフードを誕生させます。", position: { x: 0, z: 2.1 }, interactionRadius: 2, positionClassName: "left-[47%] top-[43%]", accent: "bg-[#87a85a]" },
  { id: "hero_home", name: "主人公の家", description: "パーティと現在FEを確認できます。", position: { x: -5.25, z: 7.6 }, interactionRadius: 2, positionClassName: "left-[18%] top-[72%]", accent: "bg-[#c56b44]" },
  { id: "inn", name: "宿屋", description: "旅の疲れをいやす場所です。", position: { x: 5.5, z: 7.45 }, interactionRadius: 2, positionClassName: "left-[70%] top-[74%]", accent: "bg-[#8973bd]" },
  { id: "bakery", name: "パン屋", description: "焼きたての香りがする店です。", position: { x: -5.35, z: -2.35 }, interactionRadius: 1.9, positionClassName: "left-[21%] top-[32%]", accent: "bg-[#d5a14b]" },
  { id: "researcher", name: "料理研究家", description: "料理の研究をしている家です。", position: { x: 5.55, z: -2.65 }, interactionRadius: 1.9, positionClassName: "left-[78%] top-[29%]", accent: "bg-[#5f9aa0]" },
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

const getMoveDefinition = (id: string) => {
  const moveDefinition = sampleMoveDefinitions.find((move) => move.id === id);
  if (!moveDefinition) throw new RangeError(`MoveDefinition not found: ${id}.`);
  return moveDefinition;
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
): BattleEnemyInput => ({
  instanceId: foodInstanceId(instanceId),
  foodId: foodDefinition.id,
  experience,
  inheritedStatBonuses: zeroStats(),
  knownMoveIds: [getFirstMoveId(foodDefinition)],
});

const createDungeonBattleState = (saveData: PlayerSaveData, stage: DungeonStageDefinition): BattleState => {
  const initialBattleState = createBattleState({
    battleId: createBrowserId(`battle_${stage.id}`),
    battleType: stage.isBoss ? "boss" : "normal",
    firstSide: "player",
    playerParty: getPlayerBattleParty(saveData),
    enemyParty: stage.enemyFoodIds.map((enemyFoodId, index) =>
      createEnemyInput(getFoodDefinition(enemyFoodId), createBrowserId(`${stage.id}_enemy_${index + 1}`), stage.enemyExperience),
    ),
    foodDefinitions: foodCatalog,
    moveDefinitions: sampleMoveDefinitions,
    experienceTables,
    growthCurves,
  });
  return { ...beginPlayerCommandSelection(initialBattleState), logs: [{ type: "battle-start" }, { type: "turn-start", turnNumber: 1 }] };
};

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

const getSaveStatusText = (saveAvailability: SaveAvailability) => {
  if (saveAvailability === "checking") return "セーブを確認中...";
  if (saveAvailability === "available") return "セーブデータがあります";
  if (saveAvailability === "missing") return "セーブデータがありません";
  return "セーブ確認に失敗しました";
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

const getSavedWorldLocationLabel = (location: SavedWorldLocation) => {
  if (location.destination === "food-town") return "フードタウン";
  if (location.destination === "recipe-map") return "レシピマップ";
  if (location.destination === "sakura-road") return getSakuraRoadMapById(location.mapId).displayName;
  if (location.destination === "sakura-stage") return getSakuraStageMapById(location.mapId).displayName;
  return "フードタウン";
};

const TitleWoodButton = ({ children, disabled, isProcessing = false, onClick }: { children: string; disabled: boolean; isProcessing?: boolean; onClick?: () => void }) => (
  <button type="button" onClick={onClick} disabled={disabled} className="min-h-14 w-full rounded-[18px] border-[3px] border-[#623716] bg-[#a96327] px-6 text-xl font-black text-[#fff4d4] shadow-[0_6px_0_#623716] disabled:opacity-60">
    {isProcessing ? "準備中..." : children}
  </button>
);

const isMenuKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

export default function Home() {
  const [gameView, setGameView] = useState<GameView>({ type: "title" });
  const [recipeMapProgress, setRecipeMapProgress] = useState<RecipeMapProgress>(createInitialRecipeMapProgress);
  const [saveAvailability, setSaveAvailability] = useState<SaveAvailability>("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, setMapMessage] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentMenuTab, setCurrentMenuTab] = useState<MenuTabId>("formation");
  const [selectedFacilityId, setSelectedFacilityId] = useState<FoodTownFacilityId>("hero_home");
  const [openedFacilityId, setOpenedFacilityId] = useState<FoodTownFacilityId | null>(null);
  const [openedRecipeMapLandmarkId, setOpenedRecipeMapLandmarkId] = useState<RecipeMapLandmarkId | null>(null);
  const [draftPartyInstanceIds, setDraftPartyInstanceIds] = useState<FoodInstanceId[]>([]);
  const [partyFormationCursorIndex, setPartyFormationCursorIndex] = useState(0);
  const [partyFormationError, setPartyFormationError] = useState<string | null>(null);
  const [foodListCursorIndex, setFoodListCursorIndex] = useState(0);
  const [selectedFoodListInstanceId, setSelectedFoodListInstanceId] = useState<FoodInstanceId | null>(null);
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
  const [foodTownSceneInitialPosition, setFoodTownSceneInitialPosition] = useState<readonly [number, number, number]>(foodTownInitialPosition);
  const foodTownPositionRef = useRef<readonly [number, number, number]>(foodTownInitialPosition);
  const sakuraRoadLocationRef = useRef<{ mapId: string; playerPosition: readonly [number, number, number] } | null>(null);
  const sakuraStageSnapshotRef = useRef<SavedStageExplorationState | null>(null);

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
  const canOpenMenu =
    activeStageClearResult === null &&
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
        name: food.isHero ? food.heroName : definition.name,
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

    if (location.destination === "recipe-map") return { type: "recipe-map" };

    if (location.destination === "sakura-road") {
      const map = getSakuraRoadMapById(location.mapId);
      const playerPosition = createPositionTuple(location.position, map.playerSpawn);
      sakuraRoadLocationRef.current = { mapId: map.id, playerPosition };
      return { type: "sakura-road", returnState: { mapId: map.id, playerPosition } };
    }

    if (location.destination === "sakura-stage") {
      const savedStageState = saveData.stageExplorationStates.find((state) => state.stageId === SAKURA_STAGE_DEFINITION.id) ?? null;
      const map = getSakuraStageMapById(savedStageState?.currentMapId ?? location.mapId);
      const playerPosition = isFinitePositionTuple(savedStageState?.playerPosition)
        ? savedStageState.playerPosition
        : createPositionTuple(location.position, map.playerSpawn);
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
    return { type: "food-town" };
  };

  const enterSavedGame = (saveData: PlayerSaveData) => {
    setActiveSaveData(saveData);
    setRecipeMapProgress(saveData.recipeMapProgress);
    resetPartyFormationDraft(saveData);
    setSelectedFacilityId("hero_home");
    setOpenedFacilityId(null);
    setIsMiracleCookingOpen(false);
    setOpenedRecipeMapLandmarkId(null);
    setIsMenuOpen(false);
    setManualSaveStatus("idle");
    setManualSaveMessage(null);
    setGameView(restoreGameViewFromSaveData(saveData));
  };

  const handleBeginGame = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setIsMenuOpen(false);
    setErrorMessage(null);
    try {
      const hasSaveData = hasLoadablePlayerSave({ storage: localStorageAdapter });
      const saveData = hasSaveData
        ? continuePlayerSave({ storage: localStorageAdapter })
        : startNewPlayerSave({
            storage: localStorageAdapter,
            createInitialSaveInput: () => {
              const createdAt = new Date().toISOString();
              return { saveId: saveId(createBrowserId("save")), heroName: defaultHeroName, createdAt, heroInstanceId: foodInstanceId(createBrowserId("food_instance_hero")) };
            },
          });
      if (saveData === null) throw new Error("Save data could not be loaded.");
      setSaveAvailability("available");
      enterSavedGame(saveData);
    } catch {
      setSaveAvailability("error");
      setErrorMessage("セーブデータを読み込めませんでした。");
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

  const menuFoodListItems = useMemo<MenuFoodListItemViewModel[]>(() => {
    if (!activeSaveData) return [];
    const partyInstanceIds = new Set(activeSaveData.partyInstanceIds);
    return activeSaveData.ownedFoods.map((food, index) => {
      const definition = getFoodDefinition(food.foodId);
      return {
        instanceId: food.instanceId,
        name: food.isHero ? food.heroName : definition.name,
        level: food.level,
        rank: getFoodRankLabel(definition.rank),
        system: getFoodSystemLabel(definition.system),
        spritePath: definition.spritePath,
        isPartyMember: partyInstanceIds.has(food.instanceId),
        isCursor: foodListCursorIndex === index,
      };
    });
  }, [activeSaveData, foodListCursorIndex]);

  const selectedFoodListDetail = useMemo<MenuFoodDetailViewModel | null>(() => {
    if (!activeSaveData || !isFoodDetailOpen || !selectedFoodListInstanceId) return null;
    const food = activeSaveData.ownedFoods.find((candidate) => candidate.instanceId === selectedFoodListInstanceId);
    if (!food) return null;
    const definition = getFoodDefinition(food.foodId);
    const item = menuFoodListItems.find((candidate) => candidate.instanceId === food.instanceId);
    return {
      instanceId: food.instanceId,
      name: food.isHero ? food.heroName : definition.name,
      level: food.level,
      rank: getFoodRankLabel(definition.rank),
      system: getFoodSystemLabel(definition.system),
      spritePath: definition.spritePath,
      isPartyMember: item?.isPartyMember ?? activeSaveData.partyInstanceIds.includes(food.instanceId),
      isCursor: item?.isCursor ?? false,
      experience: food.experience,
      hp: food.stats.hp,
      attack: food.stats.attack,
      defense: food.stats.defense,
      sp: food.stats.sp,
      knownMoveNames: food.knownMoveIds.map((moveIdValue) => getMoveDefinition(moveIdValue).name),
      miracleCookingCount: food.miracleCookingCount,
    };
  }, [activeSaveData, isFoodDetailOpen, menuFoodListItems, selectedFoodListInstanceId]);

  const handleOpenFoodDetail = useCallback((instanceId: FoodInstanceId) => {
    if (!activeSaveData?.ownedFoods.some((food) => food.instanceId === instanceId)) return;
    setSelectedFoodListInstanceId(instanceId);
    setIsFoodDetailOpen(true);
  }, [activeSaveData]);

  const handleSelectMenuTab = useCallback(
    (tabId: MenuTabId) => {
      setCurrentMenuTab(tabId);
      if (tabId === "formation" && activeSaveData) resetPartyFormationDraft(activeSaveData);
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
    [activeSaveData, resetPartyFormationDraft],
  );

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
      const playerPosition = snapshot?.playerPosition ?? gameView.returnState?.playerPosition ?? map.playerSpawn;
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
    return {
      foods: menuFoodListItems,
      detail: selectedFoodListDetail,
      isDetailOpen: isFoodDetailOpen,
      onOpenDetail: handleOpenFoodDetail,
      onSetCursorIndex: setFoodListCursorIndex,
    };
  }, [activeSaveData, handleOpenFoodDetail, isFoodDetailOpen, menuFoodListItems, selectedFoodListDetail]);

  const menuEncyclopediaItems = useMemo<MenuEncyclopediaItemViewModel[]>(() => {
    if (!activeSaveData) return [];
    const discoveredFoodIds = new Set(activeSaveData.discoveredFoodIds);
    return [...foodCatalog]
      .sort((a, b) => a.encyclopediaNo - b.encyclopediaNo)
      .map((foodDefinition, index) => ({
        foodId: foodDefinition.id,
        encyclopediaNo: foodDefinition.encyclopediaNo,
        name: foodDefinition.name,
        spritePath: foodDefinition.spritePath,
        isDiscovered: discoveredFoodIds.has(foodDefinition.id),
        isCursor: encyclopediaCursorIndex === index,
      }));
  }, [activeSaveData, encyclopediaCursorIndex]);

  const selectedEncyclopediaDetail = useMemo<MenuEncyclopediaDetailViewModel | null>(() => {
    if (!activeSaveData || !isEncyclopediaDetailOpen || !selectedEncyclopediaFoodId) return null;
    if (!activeSaveData.discoveredFoodIds.includes(selectedEncyclopediaFoodId)) return null;
    const foodDefinition = getFoodDefinition(selectedEncyclopediaFoodId);
    const normalRecipeName = foodDefinition.recipeId ? getRecipeDefinition(foodDefinition.recipeId).name : null;
    return {
      foodId: foodDefinition.id,
      encyclopediaNo: foodDefinition.encyclopediaNo,
      name: foodDefinition.name,
      spritePath: foodDefinition.spritePath,
      rank: getFoodRankLabel(foodDefinition.rank),
      system: getFoodSystemLabel(foodDefinition.system),
      description: `${foodDefinition.name}は${getFoodSystemLabel(foodDefinition.system)}系統の${getFoodRankLabel(foodDefinition.rank)}ランクフードです。`,
      normalRecipeName,
    };
  }, [activeSaveData, isEncyclopediaDetailOpen, selectedEncyclopediaFoodId]);

  const handleOpenEncyclopediaDetail = useCallback((foodIdValue: FoodId) => {
    if (!foodCatalog.some((foodDefinition) => foodDefinition.id === foodIdValue)) return;
    setSelectedEncyclopediaFoodId(foodIdValue);
    setIsEncyclopediaDetailOpen(true);
  }, []);

  const menuEncyclopediaData = useMemo<MenuEncyclopediaPageData | undefined>(() => {
    if (!activeSaveData) return undefined;
    return {
      foods: menuEncyclopediaItems,
      detail: selectedEncyclopediaDetail,
      discoveredCount: new Set(activeSaveData.discoveredFoodIds).size,
      totalCount: foodCatalog.length,
      isDetailOpen: isEncyclopediaDetailOpen,
      onOpenDetail: handleOpenEncyclopediaDetail,
      onSetCursorIndex: setEncyclopediaCursorIndex,
    };
  }, [
    activeSaveData,
    handleOpenEncyclopediaDetail,
    isEncyclopediaDetailOpen,
    menuEncyclopediaItems,
    selectedEncyclopediaDetail,
  ]);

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

        if (key === "Escape" && gameView.type === "food-town" && openedFacilityId !== null) {
          event.preventDefault();
          setOpenedFacilityId(null);
          return;
        }

        if (key === "Escape" && gameView.type === "recipe-map" && openedRecipeMapLandmarkId !== null) {
          event.preventDefault();
          setOpenedRecipeMapLandmarkId(null);
          return;
        }

        if (isToggleKey && canOpenMenu) {
          event.preventDefault();
          if (currentMenuTab === "formation" && activeSaveData) resetPartyFormationDraft(activeSaveData);
          setIsMenuOpen(true);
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
          const targetFood = [...foodCatalog].sort((a, b) => a.encyclopediaNo - b.encyclopediaNo)[encyclopediaCursorIndex];
          if (targetFood) handleOpenEncyclopediaDetail(targetFood.id);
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
    gameView.type,
    openedFacilityId,
    openedRecipeMapLandmarkId,
    partyFormationCursorIndex,
    resetPartyFormationDraft,
  ]);

  const handleCloseMiracleCooking = useCallback(() => {
    setIsMiracleCookingOpen(false);
  }, []);

  const handleCompleteMiracleCooking = useCallback((nextPlayerSaveData: PlayerSaveData) => {
    setActiveSaveData(nextPlayerSaveData);
    setRecipeMapProgress(nextPlayerSaveData.recipeMapProgress);
    setSaveAvailability("available");
  }, []);

  const handleOpenRecipeMap = useCallback(() => {
    setIsMiracleCookingOpen(false);
    setGameView({ type: "recipe-map" });
    setMapMessage("レシピマップへ移動しました。");
  }, []);

  const handleNavigateWorldDestination = useCallback((destinationId: WorldDestinationId) => {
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
    setOpenedRecipeMapLandmarkId(null);
  }, []);

  const handleReturnFromStageClear = useCallback((result: StageClearResult) => {
    if (isReturningFromStageClear) return;
    setIsReturningFromStageClear(true);
    setIsMenuOpen(false);
    setOpenedFacilityId(null);
    setOpenedRecipeMapLandmarkId(null);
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
      const battleState = createBattleStateFromBattleDefinition(activeSaveData, battleDefinition);
      setErrorMessage(null);
      setIsMenuOpen(false);
      setMapMessage(null);
      setGameView({
        type: "battle",
        battleInput: {
          source: "dungeon-encounter",
          battleDefinition,
          battleState,
          rewardDefinition: battleDefinition.rewardDefinition,
        },
      });
    } catch {
      setErrorMessage("エンカウントバトルを開始できませんでした。");
    }
  }, [activeSaveData]);

  const handleDebugGoFoodTown = useCallback(() => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setOpenedRecipeMapLandmarkId(null);
    setMapMessage("フードタウンへ移動しました。");
    foodTownPositionRef.current = foodTownInitialPosition;
    setFoodTownSceneInitialPosition(foodTownInitialPosition);
    setGameView({ type: "food-town" });
  }, []);

  const handleDebugGoRecipeMap = useCallback(() => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setOpenedRecipeMapLandmarkId(null);
    setMapMessage("レシピマップへ移動しました。");
    setGameView({ type: "recipe-map" });
  }, []);

  const handleDebugGoSakuraRoadMap = useCallback((mapId: "sakura-road-1" | "sakura-road-2" | "sakura-road-3") => {
    setIsMenuOpen(false);
    setIsReturningFromStageClear(false);
    setOpenedFacilityId(null);
    setOpenedRecipeMapLandmarkId(null);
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
    setOpenedRecipeMapLandmarkId(null);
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
    setOpenedRecipeMapLandmarkId(null);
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

  const handleDebugStartEncounter = useCallback((encounterId: "sakura-road-normal-1" | "sakura-road-normal-2" | "sakura-road-normal-3") => {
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

    if (facility.id === "recipe_map_exit") {
      setOpenedFacilityId(null);
      setIsMiracleCookingOpen(false);
      handleOpenRecipeMap();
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
  }, [handleOpenRecipeMap]);

  const handleRecipeMapLandmarkInteract = useCallback((entranceId: RecipeMapLandmarkId) => {
    setOpenedRecipeMapLandmarkId(entranceId);
  }, []);

  const handleConfirmRecipeMapLandmark = useCallback((landmarkId: RecipeMapLandmarkId) => {
    const landmark = RECIPE_MAP_LANDMARKS.find((candidate) => candidate.id === landmarkId);
    if (!landmark) return;
    handleNavigateWorldDestination(landmark.destinationId);
    setMapMessage(`${landmark.name}へ移動しました。`);
  }, [handleNavigateWorldDestination]);

  const handleStartDungeonStage = (dungeon: DungeonDefinition, stage: DungeonStageDefinition) => {
    if (!activeSaveData || !isStageUnlocked(dungeon, stage, recipeMapProgress)) return;
    try {
      const battleState = createDungeonBattleState(activeSaveData, stage);
      setErrorMessage(null);
      setMapMessage(null);
      setIsMenuOpen(false);
      setGameView({ type: "battle", battleInput: { source: "dungeon-stage", dungeonId: dungeon.id, stageId: stage.id, battleState, rewardDefinition: stage.rewardDefinition } });
    } catch {
      setErrorMessage("バトルを開始できませんでした。");
    }
  };

  const handleBattleComplete = (result: BattleCompletionResult) => {
    setIsMenuOpen(false);
    setActiveSaveData(result.savedPlayerSaveData);
    setSaveAvailability("available");
    if (gameView.type !== "battle") {
      setGameView({ type: "recipe-map" });
      return;
    }
    if (gameView.battleInput.source === "dungeon-encounter") {
      const { battleDefinition } = gameView.battleInput;
      const { returnContext } = battleDefinition;
      setRecipeMapProgress(result.savedPlayerSaveData.recipeMapProgress);
      setMapMessage(getCompletionMessage(result));
      if (returnContext.returnScene === "stage") {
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
        setGameView({
          type: "sakura-stage",
          returnState: {
            defeatedBossGateIds,
            defeatedEnemySymbolIds,
            ignoredEnemySymbolId: returnContext.battleSource === "enemy-symbol" ? returnContext.enemySymbolId : undefined,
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
      sakuraRoadLocationRef.current = {
        mapId: returnContext.mapId,
        playerPosition: returnContext.playerPosition,
      };
      setGameView({
        type: "sakura-road",
        returnState: {
          ignoredEnemySymbolId: returnContext.enemySymbolId,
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
        const saveDataWithStageRewards = applyRecipeRewardsToPlayerSaveData({ saveData: saveDataWithRecipeMapProgress, recipeIds: stage.recipeRewardIds, recipeDefinitions: sampleRecipeDefinitions });
        const savedSaveData = savePlayerSaveData({ saveData: saveDataWithStageRewards, updatedAt: new Date().toISOString(), storage: localStorageAdapter });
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

  if (gameView.type === "battle" && activeSaveData) {
    return (
      <BattleContainer
        key={gameView.battleInput.battleState.battleId}
        evolutionRules={sampleEvolutionRules}
        experienceTables={experienceTables}
        foodDefinitions={foodCatalog}
        initialBattleState={gameView.battleInput.battleState}
        initialPlayerSaveData={activeSaveData}
        moveDefinitions={sampleMoveDefinitions}
        onBattleComplete={handleBattleComplete}
        rewardDefinition={gameView.battleInput.rewardDefinition}
        storage={localStorageAdapter}
      />
    );
  }

  if (gameView.type === "food-town" && activeSaveData) {
    return (
      <GameViewport>
        <FoodTownView
          activeSaveData={activeSaveData}
          isMiracleCookingOpen={isMiracleCookingOpen}
          partyFoods={activePartyFoods}
          selectedFacility={selectedFacility}
          onInteractFacility={handleFoodTownFacilityInteract}
          isMenuOpen={isMenuOpen}
          isFacilityPanelOpen={openedFacilityId !== null}
          initialPlayerPosition={foodTownSceneInitialPosition}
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
            playerSaveData={activeSaveData}
          />
        ) : null}
        <MenuContainer currentTabId={currentMenuTab} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} save={menuSaveData} isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
        {worldDebugMenu}
      </GameViewport>
    );
  }

  if (gameView.type === "sakura-road" && activeSaveData) {
    return (
      <GameViewport>
        <SakuraRoadScene
          initialMapId={gameView.returnState?.mapId}
          initialIgnoredEnemySymbolId={gameView.returnState?.ignoredEnemySymbolId}
          initialPlayerPosition={gameView.returnState?.playerPosition}
          isInteractionLocked={isMenuOpen}
          onBattleRequest={handleDungeonBattleRequest}
          onLocationChange={(mapId, playerPosition) => {
            sakuraRoadLocationRef.current = { mapId, playerPosition };
          }}
          onNavigate={handleNavigateWorldDestination}
        />
        <MenuContainer currentTabId={currentMenuTab} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} save={menuSaveData} isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
        {worldDebugMenu}
      </GameViewport>
    );
  }

  if (gameView.type === "sakura-stage" && activeSaveData) {
    const stageClearResult = gameView.returnState?.stageClearResult ?? null;
    const stageClearDefinition = stageClearResult ? getSakuraStageClearDefinitionById(stageClearResult.stageClearDefinitionId) : null;
    return (
      <GameViewport>
        <SakuraStageScene
          defeatedBossGateIds={gameView.returnState?.defeatedBossGateIds}
          defeatedEnemySymbolIds={gameView.returnState?.defeatedEnemySymbolIds}
          ignoredEnemySymbolId={gameView.returnState?.ignoredEnemySymbolId}
          initialMapId={gameView.returnState?.mapId}
          initialPlayerPosition={gameView.returnState?.playerPosition}
          isInteractionLocked={isMenuOpen || stageClearResult !== null}
          onBattleRequest={handleDungeonBattleRequest}
          onExplorationSnapshotChange={(snapshot) => {
            sakuraStageSnapshotRef.current = snapshot;
          }}
          onNavigateWorld={handleNavigateWorldDestination}
          onReturnToSakuraRoad={handleReturnToSakuraRoadFromStage}
          openedChestIds={gameView.returnState?.openedChestIds}
          sparringVictoryIds={gameView.returnState?.sparringVictoryIds}
        />
        <MenuContainer currentTabId={currentMenuTab} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} save={menuSaveData} isOpen={stageClearResult === null && isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
        {stageClearResult && stageClearDefinition ? (
          <StageClearScreen
            definition={stageClearDefinition}
            isReturning={isReturningFromStageClear}
            result={stageClearResult}
            onReturn={() => handleReturnFromStageClear(stageClearResult)}
          />
        ) : null}
        {worldDebugMenu}
      </GameViewport>
    );
  }

  if ((gameView.type === "recipe-map" || gameView.type === "dungeon") && activeSaveData) {
    return (
      <GameViewport>
        {gameView.type === "dungeon" ? (
          <DungeonStagePanel dungeon={getDungeonDefinition(gameView.dungeonId)} progress={recipeMapProgress} onBackToMap={() => { setGameView({ type: "recipe-map" }); setMapMessage("レシピマップへ戻りました。"); }} onStartStage={handleStartDungeonStage} />
        ) : (
          <RecipeMapPanel
            isInteractionLocked={isMenuOpen || openedRecipeMapLandmarkId !== null}
            openedLandmarkId={openedRecipeMapLandmarkId}
            onCloseLandmark={() => setOpenedRecipeMapLandmarkId(null)}
            onConfirmLandmark={handleConfirmRecipeMapLandmark}
            onInteractLandmark={handleRecipeMapLandmarkInteract}
          />
        )}
        <MenuContainer currentTabId={currentMenuTab} encyclopedia={menuEncyclopediaData} foodList={menuFoodListData} formation={menuFormationData} save={menuSaveData} isOpen={gameView.type === "recipe-map" && isMenuOpen} onClose={() => setIsMenuOpen(false)} onSelectTab={handleSelectMenuTab} />
        {worldDebugMenu}
      </GameViewport>
    );
  }

  return <TitleView errorMessage={errorMessage} isProcessing={isProcessing} saveAvailability={saveAvailability} onBeginGame={handleBeginGame} />;
}

const TitleView = ({ errorMessage, isProcessing, onBeginGame, saveAvailability }: { errorMessage: string | null; isProcessing: boolean; saveAvailability: SaveAvailability; onBeginGame: () => void }) => (
  <main className="relative min-h-screen overflow-hidden bg-[#eebf67] px-4 py-6 text-[#3b2414]">
    <section className="relative z-10 mx-auto flex min-h-[calc(100vh-3rem)] max-w-5xl flex-col items-center justify-center gap-5">
      <div className="rounded-[32px] border-[5px] border-[#603817] bg-[#d98c34] px-8 py-5 text-center shadow-[0_8px_0_#603817]">
        <p className="text-sm font-black tracking-[0.28em] text-[#fff1c2]">料理本をひらく</p>
        <h1 className="text-5xl font-black leading-none text-[#ffe08a] sm:text-7xl">タマゴゥ！</h1>
      </div>
      <div className="grid w-full max-w-4xl gap-4 rounded-[34px] border-[5px] border-[#6d4322] bg-[#f6ddb0] p-4 shadow-[0_10px_0_#6d4322] md:grid-cols-[1fr_1.1fr]">
        <div className="rounded-[24px] border-2 border-[#d1a467] bg-[#fff2cf] p-5">
          <p className="text-sm font-black text-[#7a4a25]">はじめる準備</p>
          <p className="mt-3 text-sm font-bold leading-7">セーブデータを読み込み、フードタウンから冒険を始めます。</p>
          <div className="mt-4 overflow-hidden rounded-[20px] border-2 border-[#d1a467] bg-[#fff9e6]"><Image src="/images/maps/recipe-map.png" alt="レシピマップ" width={900} height={520} className="h-44 w-full object-cover opacity-90" /></div>
        </div>
        <div className="flex flex-col justify-center rounded-[24px] border-2 border-[#d1a467] bg-[#fff8dc] p-5">
          <p className="text-sm font-black text-[#7a4a25]">{getSaveStatusText(saveAvailability)}</p>
          {errorMessage ? <p className="mt-3 rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-sm font-bold text-[#8d2d1f]">{errorMessage}</p> : null}
          <nav className="mt-4 grid gap-3" aria-label="タイトル操作" aria-busy={isProcessing}><TitleWoodButton onClick={onBeginGame} disabled={saveAvailability === "checking" || isProcessing} isProcessing={isProcessing}>はじめる</TitleWoodButton></nav>
        </div>
      </div>
    </section>
  </main>
);

const FoodTownView = ({
  activeSaveData,
  isFacilityPanelOpen,
  isMenuOpen,
  isMiracleCookingOpen,
  initialPlayerPosition,
  onInteractFacility,
  onPlayerPositionChange,
  partyFoods,
  selectedFacility,
}: {
  activeSaveData: PlayerSaveData;
  isFacilityPanelOpen: boolean;
  isMenuOpen: boolean;
  isMiracleCookingOpen: boolean;
  initialPlayerPosition: readonly [number, number, number];
  onInteractFacility: (facilityId: string) => void;
  onPlayerPositionChange: (position: readonly [number, number, number]) => void;
  partyFoods: ReturnType<typeof getPlayerBattleParty>;
  selectedFacility: FoodTownFacilityDefinition;
}) => (
  <>
    <FoodTownScene
      facilities={foodTownFacilities}
      initialPlayerPosition={initialPlayerPosition}
      isInteractionLocked={isMenuOpen || isFacilityPanelOpen || isMiracleCookingOpen}
      onInteractFacility={onInteractFacility}
      onPlayerPositionChange={onPlayerPositionChange}
    />
    {isFacilityPanelOpen ? (
      <aside className="absolute bottom-4 right-4 top-4 z-30 w-[min(28rem,calc(100%-2rem))] overflow-y-auto rounded-[28px] border-[4px] border-[#6b4424] bg-[#fff4d4]/95 p-5 text-[#3b2414] shadow-[0_8px_0_rgba(107,68,36,0.45)]">
        <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">施設</p>
        <h2 className="mt-1 text-2xl font-black text-[#563018]">{selectedFacility.name}</h2>
        <p className="mt-3 rounded-[18px] bg-[#fff9e6] p-4 text-sm font-bold leading-7">{selectedFacility.description}</p>
        {selectedFacility.id === "hero_home" ? <div className="mt-4 grid gap-3"><HeroHomePanel activeSaveData={activeSaveData} partyFoods={partyFoods} /></div> : null}
        {selectedFacility.id !== "hero_home" ? <p className="mt-4 rounded-[18px] border-2 border-dashed border-[#d0a263] bg-[#fff9e6] px-4 py-5 text-sm font-black text-[#7a4a25]">この施設はまだ準備中です。</p> : null}
      </aside>
    ) : null}
  </>
);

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

const RecipeMapPanel = ({ isInteractionLocked, onCloseLandmark, onConfirmLandmark, onInteractLandmark, openedLandmarkId }: { isInteractionLocked: boolean; openedLandmarkId: RecipeMapLandmarkId | null; onCloseLandmark: () => void; onConfirmLandmark: (landmarkId: RecipeMapLandmarkId) => void; onInteractLandmark: (landmarkId: RecipeMapLandmarkId) => void }) => {
  const openedLandmark = RECIPE_MAP_LANDMARKS.find((landmark) => landmark.id === openedLandmarkId) ?? null;
  return (
    <>
      <RecipeMapScene isInteractionLocked={isInteractionLocked} onInteractLandmark={onInteractLandmark} />
      {openedLandmark ? (
        <div className="absolute inset-x-4 bottom-4 z-30 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4]/95 p-5 text-[#3b2414] shadow-[0_6px_0_rgba(107,68,36,0.45)]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">ランドマーク</p>
          <h2 className="mt-1 text-2xl font-black text-[#563018]">{openedLandmark.name}</h2>
          <p className="mt-3 rounded-[18px] bg-[#fff9e6] p-4 text-sm font-bold leading-7">{openedLandmark.description}</p>
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">{openedLandmark.confirmMessage}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => onConfirmLandmark(openedLandmark.id)} className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]">はい</button>
            <button type="button" onClick={onCloseLandmark} className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">いいえ</button>
          </div>
        </div>
      ) : null}
    </>
  );
};

const DungeonStagePanel = ({ dungeon, onBackToMap, onStartStage, progress }: { dungeon: DungeonDefinition; onBackToMap: () => void; onStartStage: (dungeon: DungeonDefinition, stage: DungeonStageDefinition) => void; progress: RecipeMapProgress }) => (
  <section className="rounded-[36px] border-[5px] border-[#6b4424] bg-[#fff4d4] p-5 shadow-[0_10px_0_#6b4424]"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="text-sm font-black tracking-[0.16em] text-[#90602d]">ダンジョン</p><h2 className="text-3xl font-black">{dungeon.name}</h2></div><button type="button" onClick={onBackToMap} className="rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-5 py-3 text-sm font-black shadow-[0_4px_0_#623716]">レシピマップへ戻る</button></div><ol className="mt-6 grid gap-4 md:grid-cols-3">{dungeon.stages.map((stage, index) => { const unlocked = isStageUnlocked(dungeon, stage, progress); const cleared = isStageCleared(stage, progress); return <li key={stage.id} className="rounded-[24px] border-[3px] border-[#d0a263] bg-[#fff9e6] p-4"><p className="text-sm font-black text-[#90602d]">{cleared ? "クリア済み" : unlocked ? "挑戦可能" : "未解放"}</p><h3 className="mt-1 text-xl font-black">{index + 1}. {stage.name}</h3><p className="mt-2 min-h-16 text-sm font-bold leading-6">{stage.description}</p><p className="mt-2 text-sm font-bold">レシピ報酬: {stage.recipeRewardIds.map((id) => getRecipeDefinition(id).resultFoodId).map((id) => getFoodDefinition(id).name).join(" / ")}</p><button type="button" disabled={!unlocked} onClick={() => onStartStage(dungeon, stage)} className="mt-4 min-h-11 w-full rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-base font-black text-[#fff4d4] disabled:opacity-60">{cleared ? "もう一度挑戦" : "挑戦する"}</button></li>; })}</ol></section>
);
