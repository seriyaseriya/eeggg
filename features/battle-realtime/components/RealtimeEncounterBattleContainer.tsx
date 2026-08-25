"use client";

import { useRef, useState } from "react";
import { BattleOutcomePanel } from "@/features/battle/components/BattleOutcomePanel";
import { BattleResultPanel } from "@/features/battle/components/BattleResultPanel";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import {
  calculateBattleDefeatPenalty,
  createBattleDefeatPenaltyViewModel,
} from "@/features/battle/logic/calculateBattleDefeatPenalty";
import { createBattleGrowthResultViewModels } from "@/features/battle/logic/createBattleGrowthResultViewModel";
import { createBattleRewardSummary } from "@/features/battle/logic/createBattleRewardSummary";
import { createBattleRewardViewModel } from "@/features/battle/logic/createBattleRewardViewModel";
import type {
  BattleDefeatPenaltyResult,
  BattleRewardDefinition,
  BattleRewardSummary,
  BattleRewardViewModel,
  MoveDefinition,
} from "@/features/battle/types";
import type { BattleCompletionResult } from "@/features/battle/components/BattleContainer";
import type { EvolutionRule } from "@/features/cooking/types";
import type { ExperienceTableDefinition, FoodDefinition } from "@/features/food/types";
import type { BattleRewardResult } from "@/features/food/logic/battleReward";
import {
  applyBattleRewardResultToPlayerSaveData,
  createBattleRewardResultFromSummary,
} from "@/features/save/logic/applyBattleRewardSummaryToSave";
import { applyBattleDefeatPenaltyToPlayerSaveData } from "@/features/save/logic/applyBattleDefeatPenaltyToSave";
import type { PlayerSaveData } from "@/features/save/types";
import { localStorageAdapter } from "@/features/save/storage/localStorageAdapter";
import { savePlayerSaveData } from "@/features/save/storage/playerSaveStorage";
import type { StorageAdapter } from "@/features/save/storage/types";
import {
  RealtimeProductionBattleScreen,
  type RealtimeProductionBattleCompletionResult,
} from "@/features/battle-realtime/components/RealtimeProductionBattleScreen";
import type { BattleSeCue } from "@/features/audio/logic/battleSeTypes";
import type { RealtimeProductionBattleInput } from "@/features/battle-realtime/logic/realtimeProductionAdapter";

type RealtimePostBattleView = "battle" | "outcome" | "result";

export type RealtimeEncounterBattleContainerProps = {
  evolutionRules: readonly EvolutionRule[];
  experienceTables: readonly ExperienceTableDefinition[];
  foodDefinitions: readonly Pick<FoodDefinition, "experienceTableId" | "id" | "levelRewards" | "name" | "spritePath">[];
  initialPlayerSaveData: PlayerSaveData;
  input: RealtimeProductionBattleInput;
  moveDefinitions?: readonly MoveDefinition[];
  onBattleComplete: (result: BattleCompletionResult) => void;
  onBattleResultAudioCue?: (cue: BattleSeCue) => void;
  resolveVictoryRecipeRewards?: (input: {
    saveData: PlayerSaveData;
  }) => {
    recipeRewards?: BattleRewardViewModel["recipeRewards"];
    saveData: PlayerSaveData;
  };
  rewardDefinition: BattleRewardDefinition;
  storage?: StorageAdapter;
};

const toRealtimeBattleResult = (outcome: RealtimeProductionBattleCompletionResult["outcome"]) => ({
  status: outcome,
} as const);

export const RealtimeEncounterBattleContainer = ({
  evolutionRules,
  experienceTables,
  foodDefinitions,
  initialPlayerSaveData,
  input,
  moveDefinitions = sampleMoveDefinitions,
  onBattleComplete,
  onBattleResultAudioCue,
  resolveVictoryRecipeRewards,
  rewardDefinition,
  storage = localStorageAdapter,
}: RealtimeEncounterBattleContainerProps) => {
  const [playerSaveData, setPlayerSaveData] = useState(initialPlayerSaveData);
  const [postBattleView, setPostBattleView] = useState<RealtimePostBattleView>("battle");
  const [runtimeResult, setRuntimeResult] = useState<RealtimeProductionBattleCompletionResult | null>(null);
  const [rewardSummary, setRewardSummary] = useState<BattleRewardSummary | null>(null);
  const [rewardResult, setRewardResult] = useState<BattleRewardResult | null>(null);
  const [rewardViewModel, setRewardViewModel] = useState<BattleRewardViewModel | null>(null);
  const [defeatPenaltyResult, setDefeatPenaltyResult] = useState<BattleDefeatPenaltyResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const hasReceivedRuntimeResultRef = useRef(false);
  const hasSavedRewardRef = useRef(false);
  const hasSavedDefeatRef = useRef(false);
  const hasNotifiedCompleteRef = useRef(false);
  const battleStartFeRef = useRef(initialPlayerSaveData.fe);

  const notifyBattleComplete = (completionResult: BattleCompletionResult) => {
    if (hasNotifiedCompleteRef.current) return;
    hasNotifiedCompleteRef.current = true;
    onBattleComplete(completionResult);
  };

  const receiveRuntimeResult = (result: RealtimeProductionBattleCompletionResult) => {
    if (hasReceivedRuntimeResultRef.current) return;
    hasReceivedRuntimeResultRef.current = true;
    setRuntimeResult(result);

    if (result.outcome === "surrendered") {
      notifyBattleComplete({
        outcome: "surrendered",
        savedPlayerSaveData: playerSaveData,
      });
      return;
    }

    if (result.outcome === "victory") {
      showBattleResult(result);
      return;
    }

    if (result.outcome === "defeat") {
      const penaltyResult = calculateBattleDefeatPenalty(battleStartFeRef.current);
      setDefeatPenaltyResult(penaltyResult);
    }
    setPostBattleView("outcome");
  };

  const showBattleResult = (result = runtimeResult) => {
    if (!result || result.outcome !== "victory") return;
    const summary = createBattleRewardSummary({
      battleResult: toRealtimeBattleResult(result.outcome),
      rewardDefinition,
    });
    if (!summary) return;
    const recipeRewardResolution = resolveVictoryRecipeRewards?.({ saveData: playerSaveData }) ?? {
      saveData: playerSaveData,
      recipeRewards: undefined,
    };
    setPlayerSaveData(recipeRewardResolution.saveData);

    const nextRewardResult = createBattleRewardResultFromSummary({
      saveData: recipeRewardResolution.saveData,
      partyInstanceIds: recipeRewardResolution.saveData.partyInstanceIds,
      rewardSummary: summary,
      foodDefinitions,
      experienceTables,
      evolutionRules,
    });
    const growthResults = createBattleGrowthResultViewModels({
      foodInstances: playerSaveData.ownedFoods,
      rewardResult: nextRewardResult,
      foodDefinitions,
      experienceTables,
      moveDefinitions,
      partyInstanceIds: playerSaveData.partyInstanceIds,
    });

    setRewardSummary(summary);
    setRewardResult(nextRewardResult);
    setRewardViewModel({
      ...createBattleRewardViewModel(summary),
      growthResults,
      recipeRewards: recipeRewardResolution.recipeRewards,
    });
    setPostBattleView("result");
  };

  const completeBattleResult = () => {
    if (postBattleView !== "result" || !rewardSummary || !rewardResult) return;
    if (hasSavedRewardRef.current) return;

    hasSavedRewardRef.current = true;
    setIsSaving(true);
    setSaveError(null);
    try {
      const rewardedSaveData = applyBattleRewardResultToPlayerSaveData({
        saveData: playerSaveData,
        rewardSummary,
        rewardResult,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: rewardedSaveData,
        updatedAt: new Date().toISOString(),
        storage,
      });
      setPlayerSaveData(savedSaveData);
      notifyBattleComplete({
        outcome: "victory",
        savedPlayerSaveData: savedSaveData,
        rewardSummary,
      });
    } catch (error) {
      hasSavedRewardRef.current = false;
      setSaveError(error instanceof Error ? error.message : "Battle reward save failed.");
    } finally {
      setIsSaving(false);
    }
  };

  const completeDefeat = () => {
    if (postBattleView !== "outcome" || !defeatPenaltyResult) return;
    if (hasSavedDefeatRef.current) return;

    hasSavedDefeatRef.current = true;
    setIsSaving(true);
    setSaveError(null);
    try {
      const penalizedSaveData = applyBattleDefeatPenaltyToPlayerSaveData({
        saveData: playerSaveData,
        penaltyResult: defeatPenaltyResult,
      });
      const savedSaveData = savePlayerSaveData({
        saveData: penalizedSaveData,
        updatedAt: new Date().toISOString(),
        storage,
      });
      setPlayerSaveData(savedSaveData);
      notifyBattleComplete({
        outcome: "defeat",
        savedPlayerSaveData: savedSaveData,
        defeatPenalty: defeatPenaltyResult,
      });
    } catch (error) {
      hasSavedDefeatRef.current = false;
      setSaveError(error instanceof Error ? error.message : "Battle defeat save failed.");
    } finally {
      setIsSaving(false);
    }
  };

  if (postBattleView === "battle") {
    return (
      <RealtimeProductionBattleScreen
        input={input}
        onBattleComplete={receiveRuntimeResult}
        onBattleResultAudioCue={onBattleResultAudioCue}
        rewardDefinition={rewardDefinition}
      />
    );
  }

  if (postBattleView === "outcome" && runtimeResult?.outcome === "defeat") {
    return (
      <BattleOutcomePanel
        defeatPenaltyViewModel={defeatPenaltyResult ? createBattleDefeatPenaltyViewModel(defeatPenaltyResult) : null}
        errorMessage={saveError}
        isSaving={isSaving}
        outcome="defeat"
        onContinue={completeDefeat}
      />
    );
  }

  if (postBattleView === "result" && rewardViewModel) {
    return (
      <BattleResultPanel
        errorMessage={saveError}
        isSaving={isSaving}
        onContinue={completeBattleResult}
        rewardViewModel={rewardViewModel}
      />
    );
  }

  return null;
};
