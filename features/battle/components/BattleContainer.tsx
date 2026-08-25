"use client";

import { useRef, useState } from "react";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import { BattleScreen } from "@/features/battle/components/BattleScreen";
import { getBattleAdvanceKind } from "@/features/battle/components/getBattleAdvanceKind";
import {
  getCurrentVisibleBattleLog,
  getNextVisibleLogCount,
  getVisibleBattleLogs,
  hasPendingBattleLogs,
} from "@/features/battle/components/getVisibleBattleLogs";
import type {
  BattleActionQueue,
  BattleActionSelection,
  BattleDefeatPenaltyResult,
  BattleDefeatPenaltyViewModel,
  BattleRewardDefinition,
  BattleRewardSummary,
  BattleRewardViewModel,
  BattleState,
  MoveDefinition,
} from "@/features/battle/types";
import type { EvolutionRule } from "@/features/cooking/types";
import type { ExperienceTableDefinition, FoodDefinition } from "@/features/food/types";
import type { BattleRewardResult } from "@/features/food/logic/battleReward";
import type { PlayerSaveData } from "@/features/save/types";
import type { StorageAdapter } from "@/features/save/storage/types";
import {
  advanceBattleActionResolution,
  endBattleActionResolutionTurn,
} from "@/features/battle/logic/advanceBattleActionResolution";
import { applyBattleSurrenderResult } from "@/features/battle/logic/applyBattleSurrenderResult";
import { beginBattleActionResolution } from "@/features/battle/logic/beginBattleActionResolution";
import {
  applyBattleLogEntries,
  createSurrenderedBattleLogEntry,
} from "@/features/battle/logic/battleLog";
import {
  removeLastPlayerBattleAction,
  selectPlayerBattleAction,
} from "@/features/battle/logic/battleActionSelection";
import {
  calculateBattleDefeatPenalty,
  createBattleDefeatPenaltyViewModel,
} from "@/features/battle/logic/calculateBattleDefeatPenalty";
import { createBattleActionQueue } from "@/features/battle/logic/createBattleActionQueue";
import { createBattleRewardSummary } from "@/features/battle/logic/createBattleRewardSummary";
import { createBattleGrowthResultViewModels } from "@/features/battle/logic/createBattleGrowthResultViewModel";
import { createBattleRewardViewModel } from "@/features/battle/logic/createBattleRewardViewModel";
import { createEnemyBattleActions } from "@/features/battle/logic/createEnemyBattleActions";
import { createRoundActionQueue } from "@/features/battle/logic/createRoundActionQueue";
import { getBattleViewModel } from "@/features/battle/logic/getBattleViewModel";
import { applyBattleDefeatPenaltyToPlayerSaveData } from "@/features/save/logic/applyBattleDefeatPenaltyToSave";
import {
  applyBattleRewardResultToPlayerSaveData,
  createBattleRewardResultFromSummary,
} from "@/features/save/logic/applyBattleRewardSummaryToSave";
import { localStorageAdapter } from "@/features/save/storage/localStorageAdapter";
import { savePlayerSaveData } from "@/features/save/storage/playerSaveStorage";

export type BattleCompletionResult =
  | {
      outcome: "victory";
      savedPlayerSaveData: PlayerSaveData;
      rewardSummary: BattleRewardSummary;
    }
  | {
      outcome: "defeat";
      savedPlayerSaveData: PlayerSaveData;
      defeatPenalty: BattleDefeatPenaltyResult;
    }
  | {
      outcome: "surrendered";
      savedPlayerSaveData: PlayerSaveData;
    };

export type BattleContainerProps = {
  initialBattleState: BattleState;
  initialPlayerSaveData: PlayerSaveData;
  rewardDefinition: BattleRewardDefinition;
  foodDefinitions: readonly Pick<FoodDefinition, "experienceTableId" | "id" | "levelRewards" | "name" | "spritePath">[];
  experienceTables: readonly ExperienceTableDefinition[];
  evolutionRules: readonly EvolutionRule[];
  moveDefinitions?: readonly MoveDefinition[];
  resolveVictoryRecipeRewards?: (input: {
    saveData: PlayerSaveData;
  }) => {
    recipeRewards?: BattleRewardViewModel["recipeRewards"];
    saveData: PlayerSaveData;
  };
  storage?: StorageAdapter;
  onBattleComplete: (result: BattleCompletionResult) => void;
};

type BattlePostBattleView = "battle" | "outcome" | "result" | "completed";

const BATTLE_RANDOM_ROLL_COUNT = 20;
const RANDOM_UINT32_RANGE = 0x100000000;

const createRandomRolls = (count: number) => {
  const cryptoSource = globalThis.crypto;
  if (!cryptoSource) {
    throw new Error("BattleContainer requires crypto.getRandomValues for battle random rolls.");
  }

  const values = new Uint32Array(count);
  cryptoSource.getRandomValues(values);
  return Array.from(values, (value) => value / RANDOM_UINT32_RANGE);
};

const createBattleRoundRandom = () => ({
  hitRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
  damageRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
  effectChanceRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
  randomRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
  moveRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
  targetRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
});

export const BattleContainer = ({
  experienceTables,
  evolutionRules,
  foodDefinitions,
  initialBattleState,
  initialPlayerSaveData,
  moveDefinitions = sampleMoveDefinitions,
  onBattleComplete,
  resolveVictoryRecipeRewards,
  rewardDefinition,
  storage = localStorageAdapter,
}: BattleContainerProps) => {
  const [battleState, setBattleState] = useState(initialBattleState);
  const [playerSaveData, setPlayerSaveData] = useState(initialPlayerSaveData);
  const [actionQueue, setActionQueue] = useState<BattleActionQueue>([]);
  const [visibleLogCount, setVisibleLogCount] = useState(0);
  const [postBattleView, setPostBattleView] = useState<BattlePostBattleView>("battle");
  const [battleRewardSummary, setBattleRewardSummary] = useState<BattleRewardSummary | null>(null);
  const [battleRewardResult, setBattleRewardResult] =
    useState<BattleRewardResult | null>(null);
  const [battleRewardViewModel, setBattleRewardViewModel] =
    useState<BattleRewardViewModel | null>(null);
  const [battleDefeatPenaltyResult, setBattleDefeatPenaltyResult] =
    useState<BattleDefeatPenaltyResult | null>(null);
  const [battleDefeatPenaltyViewModel, setBattleDefeatPenaltyViewModel] =
    useState<BattleDefeatPenaltyViewModel | null>(null);
  const [postBattleSaveError, setPostBattleSaveError] = useState<string | null>(null);
  const [isSavingPostBattle, setIsSavingPostBattle] = useState(false);
  const [battleCompletionResult, setBattleCompletionResult] =
    useState<BattleCompletionResult | null>(null);
  const [hasReceivedBattleCompletionResult, setHasReceivedBattleCompletionResult] = useState(false);
  const hasSavedBattleRewardRef = useRef(false);
  const hasSavedBattleDefeatPenaltyRef = useRef(false);
  const hasNotifiedBattleCompleteRef = useRef(false);
  const battleStartFeRef = useRef(initialPlayerSaveData.fe);
  const viewModel = getBattleViewModel(battleState, moveDefinitions);
  const normalizedVisibleLogCount = visibleLogCount > viewModel.logs.length ? 0 : visibleLogCount;
  const hasNextLog = hasPendingBattleLogs(normalizedVisibleLogCount, viewModel.logs.length);
  const battleAdvanceKind = getBattleAdvanceKind({
    hasPendingLogs: hasNextLog,
    isBattleFinished: battleState.result.status !== "ongoing",
    hasQueuedActions: actionQueue.length > 0,
    phase: battleState.phase,
  });
  const visibleLogs = getVisibleBattleLogs(viewModel.logs, normalizedVisibleLogCount, 3);
  const currentVisibleLog = getCurrentVisibleBattleLog(viewModel.logs, normalizedVisibleLogCount);

  const selectAction = (action: BattleActionSelection) => {
    if (postBattleView !== "battle") return;
    if (battleAdvanceKind !== "none") return;
    setBattleState((current) => selectPlayerBattleAction(current, action, moveDefinitions));
  };

  const undoLastAction = () => {
    if (postBattleView !== "battle") return;
    if (battleAdvanceKind !== "none") return;
    setBattleState((current) => removeLastPlayerBattleAction(current));
  };

  const surrenderBattle = (actorId: BattleActionSelection["actorId"]) => {
    if (postBattleView !== "battle") return;
    if (battleAdvanceKind !== "none") return;

    setActionQueue([]);
    setBattleState((current) =>
      applyBattleLogEntries(
        applyBattleSurrenderResult({
          state: current,
          actorId,
        }),
        [createSurrenderedBattleLogEntry()],
      ),
    );
  };

  const showNextLog = () => {
    setVisibleLogCount((current) =>
      getNextVisibleLogCount(current > viewModel.logs.length ? 0 : current, viewModel.logs.length),
    );
  };

  const executeRound = () => {
    if (postBattleView !== "battle") return;
    if (battleAdvanceKind !== "none") return;

    const resolvingState = beginBattleActionResolution(battleState);
    const roundRandom = createBattleRoundRandom();
    const enemyActions = createEnemyBattleActions({
      state: resolvingState,
      moveDefinitions,
      moveRolls: roundRandom.moveRolls,
      targetRolls: roundRandom.targetRolls,
    });
    const queue = createRoundActionQueue({
      state: resolvingState,
      playerQueue: createBattleActionQueue(resolvingState),
      enemyActions,
      moveDefinitions,
    });

    setActionQueue(queue);
    setBattleState(resolvingState);
  };

  const advanceBattle = () => {
    if (battleAdvanceKind === "show-next-log") {
      showNextLog();
      return;
    }

    if (battleAdvanceKind === "resolve-next-action") {
      const resolved = advanceBattleActionResolution({
        state: battleState,
        queue: actionQueue,
        moveDefinitions,
        hitRoll: createRandomRolls(1)[0],
        damageRoll: createRandomRolls(1)[0],
        damageRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
        effectChanceRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
        randomRolls: createRandomRolls(BATTLE_RANDOM_ROLL_COUNT),
      });
      setActionQueue(resolved.remainingQueue);
      setBattleState(resolved.state);
      return;
    }

    if (battleAdvanceKind === "end-turn") {
      setActionQueue([]);
      setBattleState(endBattleActionResolutionTurn({ state: battleState }));
      return;
    }

    if (battleAdvanceKind === "show-battle-outcome") {
      if (battleState.result.status === "surrendered") {
        setBattleCompletionResult({
          outcome: "surrendered",
          savedPlayerSaveData: playerSaveData,
        });
        setPostBattleView("completed");
        return;
      }

      if (battleState.result.status === "defeat") {
        const penaltyResult = calculateBattleDefeatPenalty(battleStartFeRef.current);
        setBattleDefeatPenaltyResult(penaltyResult);
        setBattleDefeatPenaltyViewModel(createBattleDefeatPenaltyViewModel(penaltyResult));
      }
      setPostBattleView("outcome");
    }
  };

  const showBattleResult = () => {
    if (battleState.result.status !== "victory") return;
    const rewardSummary = createBattleRewardSummary({
      battleResult: battleState.result,
      rewardDefinition,
    });
    if (!rewardSummary) return;
    const recipeRewardResolution = resolveVictoryRecipeRewards?.({ saveData: playerSaveData }) ?? {
      saveData: playerSaveData,
      recipeRewards: undefined,
    };
    setPlayerSaveData(recipeRewardResolution.saveData);

    const rewardResult = createBattleRewardResultFromSummary({
      saveData: recipeRewardResolution.saveData,
      partyInstanceIds: recipeRewardResolution.saveData.partyInstanceIds,
      rewardSummary,
      foodDefinitions,
      experienceTables,
      evolutionRules,
    });
    const growthResults = createBattleGrowthResultViewModels({
      foodInstances: playerSaveData.ownedFoods,
      rewardResult,
      foodDefinitions,
      experienceTables,
      moveDefinitions,
      partyInstanceIds: playerSaveData.partyInstanceIds,
    });

    setBattleRewardSummary(rewardSummary);
    setBattleRewardResult(rewardResult);
    setBattleRewardViewModel({
      ...createBattleRewardViewModel(rewardSummary),
      growthResults,
      recipeRewards: recipeRewardResolution.recipeRewards,
    });
    setPostBattleView("result");
  };

  const completeBattleResult = () => {
    if (postBattleView !== "result") return;
    if (battleState.result.status !== "victory") return;
    if (!battleRewardSummary) return;
    if (!battleRewardResult) return;
    if (hasSavedBattleRewardRef.current) return;

    hasSavedBattleRewardRef.current = true;
    setIsSavingPostBattle(true);
    setPostBattleSaveError(null);

    try {
      const rewardedSaveData = applyBattleRewardResultToPlayerSaveData({
        saveData: playerSaveData,
        rewardSummary: battleRewardSummary,
        rewardResult: battleRewardResult,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: rewardedSaveData,
        updatedAt: new Date().toISOString(),
        storage,
      });

      setPlayerSaveData(savedSaveData);
      setBattleCompletionResult({
        outcome: "victory",
        savedPlayerSaveData: savedSaveData,
        rewardSummary: battleRewardSummary,
      });
      setPostBattleView("completed");
    } catch (error) {
      hasSavedBattleRewardRef.current = false;
      setPostBattleSaveError(error instanceof Error ? error.message : "報酬の保存に失敗しました。");
    } finally {
      setIsSavingPostBattle(false);
    }
  };

  const completeBattleDefeat = () => {
    if (postBattleView !== "outcome") return;
    if (battleState.result.status !== "defeat") return;
    if (!battleDefeatPenaltyResult) return;
    if (hasSavedBattleDefeatPenaltyRef.current) return;

    hasSavedBattleDefeatPenaltyRef.current = true;
    setIsSavingPostBattle(true);
    setPostBattleSaveError(null);

    try {
      const penalizedSaveData = applyBattleDefeatPenaltyToPlayerSaveData({
        saveData: playerSaveData,
        penaltyResult: battleDefeatPenaltyResult,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: penalizedSaveData,
        updatedAt: new Date().toISOString(),
        storage,
      });

      setPlayerSaveData(savedSaveData);
      setBattleCompletionResult({
        outcome: "defeat",
        savedPlayerSaveData: savedSaveData,
        defeatPenalty: battleDefeatPenaltyResult,
      });
      setPostBattleView("completed");
    } catch (error) {
      hasSavedBattleDefeatPenaltyRef.current = false;
      setPostBattleSaveError(error instanceof Error ? error.message : "敗北ペナルティの保存に失敗しました。");
    } finally {
      setIsSavingPostBattle(false);
    }
  };

  const finishBattle = () => {
    if (postBattleView !== "completed") return;
    if (!battleCompletionResult) return;
    if (hasNotifiedBattleCompleteRef.current) return;

    hasNotifiedBattleCompleteRef.current = true;
    onBattleComplete(battleCompletionResult);
    setHasReceivedBattleCompletionResult(true);
  };

  return (
    <BattleScreen
      battleDefeatPenaltyViewModel={battleDefeatPenaltyViewModel}
      battleRewardSaveError={postBattleSaveError}
      battleRewardViewModel={battleRewardViewModel}
      canAdvanceBattle={postBattleView === "battle" && battleAdvanceKind !== "none"}
      isSavingBattleReward={isSavingPostBattle}
      onActionSelect={selectAction}
      onAdvanceBattle={advanceBattle}
      onCompleteBattleDefeat={completeBattleDefeat}
      onCompleteBattleResult={completeBattleResult}
      onFinishBattle={finishBattle}
      onRoundExecute={executeRound}
      onShowBattleResult={showBattleResult}
      onSurrender={surrenderBattle}
      onUndoLastAction={undoLastAction}
      postBattleView={postBattleView}
      receivedBattleCompletionResult={hasReceivedBattleCompletionResult}
      currentLog={currentVisibleLog}
      visibleLogs={visibleLogs}
      viewModel={viewModel}
    />
  );
};
