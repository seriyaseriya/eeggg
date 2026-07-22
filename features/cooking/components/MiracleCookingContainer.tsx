"use client";

import { useMemo, useState } from "react";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import {
  sampleGoldenCookingRules,
  sampleNormalCookingRules,
  sampleSpecialCookingRules,
} from "@/features/cooking/data/recipes";
import {
  createMiracleCookingCandidates,
  type MiracleCookingCandidate,
} from "@/features/cooking/logic/createMiracleCookingCandidates";
import {
  createMiracleCookingResultViewModel,
  type MiracleCookingResultViewModel,
} from "@/features/cooking/logic/createMiracleCookingResultViewModel";
import { getMiracleCookingKindLabel } from "@/features/cooking/logic/miracleCookingDisplayLabels";
import { MiracleCookingPreviewPanel } from "@/features/cooking/components/MiracleCookingPreviewPanel";
import { MiracleCookingResultPanel } from "@/features/cooking/components/MiracleCookingResultPanel";
import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import { foodCatalog } from "@/features/food/data/foods";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import type { FoodId, FoodInstance, FoodInstanceId } from "@/features/food/types";
import {
  createMiracleCookingPreview,
  doesMiracleCookingPreviewMatchExecution,
  type CreateMiracleCookingPreviewResult,
  type MiracleCookingPreviewInvalidReason,
} from "@/features/save/logic/createMiracleCookingPreview";
import { executeMiracleCooking } from "@/features/save/logic/executeMiracleCooking";
import type { PlayerSaveData } from "@/features/save/types";

type MiracleCookingStep = "intro" | "select" | "confirm" | "result";

export type MiracleCookingContainerProps = {
  playerSaveData: PlayerSaveData;
  isProcessing?: boolean;
  createNewFoodInstanceId: () => FoodInstanceId;
  createTimestamp: () => string;
  onCancel: () => void;
  onComplete: (nextPlayerSaveData: PlayerSaveData) => void;
};

const MAX_PARENT_COUNT = 3;
const MIN_PARENT_LEVEL = 5;

const getFoodDefinition = (foodId: FoodId) => {
  const foodDefinition = foodCatalog.find((food) => food.id === foodId);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  return foodDefinition;
};

const getFoodInstanceName = (food: FoodInstance) =>
  food.isHero ? food.heroName : getFoodDefinition(food.foodId).name;

const isSameCandidate = (
  left: MiracleCookingCandidate | null,
  right: MiracleCookingCandidate,
) =>
  left !== null &&
  left.kind === right.kind &&
  left.resultFoodId === right.resultFoodId &&
  left.recipeId === right.recipeId;

const getParentDisabledReason = ({
  food,
  selectedParentIds,
}: {
  food: FoodInstance;
  selectedParentIds: readonly FoodInstanceId[];
}) => {
  if (food.level < MIN_PARENT_LEVEL) return "Lv.5以上が必要です。";
  if (
    selectedParentIds.length >= MAX_PARENT_COUNT &&
    !selectedParentIds.includes(food.instanceId)
  ) {
    return "選べる親は3体までです。";
  }
  return null;
};

const getNoCandidateMessage = ({
  selectedParentCount,
  selectedParents,
}: {
  selectedParentCount: number;
  selectedParents: readonly FoodInstance[];
}) => {
  if (selectedParentCount < 2) return "もう1体、料理を選んでください。";
  if (selectedParents.some((food) => food.level < MIN_PARENT_LEVEL)) {
    return "ミラクル調理にはLv.5以上の親フードが必要です。";
  }
  return "この組み合わせから生まれる料理は見つかりませんでした。";
};

const getPreviewFailureMessage = (reason: MiracleCookingPreviewInvalidReason) => {
  if (reason === "food-definition-not-found") return "結果料理の定義が見つかりません。";
  if (reason === "invalid-hero-inheritance") return "主人公を失う組み合わせでは調理できません。";
  if (reason === "invalid-parent-selection") return "親フードの状態をもう一度確認してください。";
  return "この候補は現在の親フードでは成立しません。";
};

const FoodSummary = ({
  food,
  isParty = false,
}: {
  food: FoodInstance;
  isParty?: boolean;
}) => {
  const definition = getFoodDefinition(food.foodId);
  return (
    <>
      <span className="font-black">{getFoodInstanceName(food)}</span>
      <span className="text-xs font-bold text-[#7a4a25]">
        Lv.{food.level} / {getFoodRankLabel(definition.rank)} / {getFoodSystemLabel(definition.system)}
        {isParty ? " / パーティ中" : ""}
        {food.isHero ? " / 主人公" : ""}
      </span>
    </>
  );
};

export const MiracleCookingContainer = ({
  createNewFoodInstanceId,
  createTimestamp,
  isProcessing = false,
  onCancel,
  onComplete,
  playerSaveData,
}: MiracleCookingContainerProps) => {
  const [step, setStep] = useState<MiracleCookingStep>("intro");
  const [selectedParentIds, setSelectedParentIds] = useState<FoodInstanceId[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<MiracleCookingCandidate | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [resultViewModel, setResultViewModel] = useState<MiracleCookingResultViewModel | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [hasExecuted, setHasExecuted] = useState(false);

  const selectedParents = useMemo(
    () =>
      selectedParentIds
        .map((instanceId) => playerSaveData.ownedFoods.find((food) => food.instanceId === instanceId))
        .filter((food): food is FoodInstance => food !== undefined),
    [playerSaveData.ownedFoods, selectedParentIds],
  );

  const candidates = useMemo(() => {
    if (selectedParents.length < 2) return [];
    try {
      return createMiracleCookingCandidates({
        parentInstances: selectedParents,
        foodDefinitions: foodCatalog,
        normalCookingRules: sampleNormalCookingRules,
        specialCookingRules: sampleSpecialCookingRules,
        goldenCookingRules: sampleGoldenCookingRules,
      });
    } catch {
      return [];
    }
  }, [selectedParents]);

  const activeCandidate =
    candidates.find((candidate) => isSameCandidate(selectedCandidate, candidate)) ??
    candidates[0] ??
    null;

  const previewResult = useMemo<CreateMiracleCookingPreviewResult | null>(() => {
    if (!activeCandidate) return null;
    return createMiracleCookingPreview({
      saveData: playerSaveData,
      parentFoodInstanceIds: selectedParentIds,
      candidate: activeCandidate,
      foodDefinitions: foodCatalog,
      normalCookingRules: sampleNormalCookingRules,
      specialCookingRules: sampleSpecialCookingRules,
      goldenCookingRules: sampleGoldenCookingRules,
      moveDefinitions: sampleMoveDefinitions,
    });
  }, [activeCandidate, playerSaveData, selectedParentIds]);
  const activePreview = previewResult?.success ? previewResult.preview : null;

  const toggleParent = (instanceId: FoodInstanceId) => {
    if (step !== "select") return;

    setExecutionError(null);
    setSelectedCandidate(null);
    setSelectedParentIds((current) => {
      if (current.includes(instanceId)) {
        return current.filter((selectedId) => selectedId !== instanceId);
      }
      if (current.length >= MAX_PARENT_COUNT) return current;

      const food = playerSaveData.ownedFoods.find((ownedFood) => ownedFood.instanceId === instanceId);
      if (!food || food.level < MIN_PARENT_LEVEL) return current;

      return [...current, instanceId];
    });
  };

  const clearParents = () => {
    setSelectedParentIds([]);
    setSelectedCandidate(null);
    setExecutionError(null);
  };

  const selectCandidate = (candidate: MiracleCookingCandidate) => {
    if (step !== "select") return;
    setExecutionError(null);
    setSelectedCandidate(candidate);
  };

  const execute = () => {
    if (!activeCandidate || !activePreview || isExecuting || hasExecuted || isProcessing) return;

    setIsExecuting(true);
    setExecutionError(null);
    try {
      const executionResult = executeMiracleCooking({
        saveData: playerSaveData,
        parentFoodInstanceIds: selectedParentIds,
        candidate: activeCandidate,
        foodDefinitions: foodCatalog,
        normalCookingRules: sampleNormalCookingRules,
        specialCookingRules: sampleSpecialCookingRules,
        goldenCookingRules: sampleGoldenCookingRules,
        moveDefinitions: sampleMoveDefinitions,
        modifierDefinitions: sampleModifierDefinitions,
        modifierGrantRolls: {
          grantRoll: Math.random(),
          rarityRoll: Math.random(),
          normalModifierRoll: Math.random(),
        },
        newInstanceId: createNewFoodInstanceId(),
        createdAt: createTimestamp(),
      });

      if (
        process.env.NODE_ENV === "development" &&
        !doesMiracleCookingPreviewMatchExecution({ preview: activePreview, executionResult })
      ) {
        console.warn("Miracle cooking preview does not match execution result.");
      }

      const nextResultViewModel = createMiracleCookingResultViewModel({
        miracleCookingResult: executionResult.miracleCookingResult,
        childFoodInstance: executionResult.childFoodInstance,
        foodDefinitions: foodCatalog,
        moveDefinitions: sampleMoveDefinitions,
        modifierDefinitions: sampleModifierDefinitions,
      });

      setHasExecuted(true);
      setResultViewModel(nextResultViewModel);
      onComplete(executionResult.nextPlayerSaveData);
      setStep("result");
    } catch {
      setExecutionError("調理に失敗しました。親フードと候補をもう一度確認してください。");
      setStep("select");
    } finally {
      setIsExecuting(false);
    }
  };

  const resetTransientCookingState = () => {
    setSelectedParentIds([]);
    setSelectedCandidate(null);
    setExecutionError(null);
    setResultViewModel(null);
    setHasExecuted(false);
    setStep("intro");
  };

  const close = () => {
    if (isExecuting || isProcessing) return;
    if (step === "result") resetTransientCookingState();
    onCancel();
  };

  const noCandidateMessage = getNoCandidateMessage({
    selectedParentCount: selectedParentIds.length,
    selectedParents,
  });
  const previewFailureMessage =
    previewResult && !previewResult.success
      ? getPreviewFailureMessage(previewResult.reason)
      : null;

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-[#1f160d]/60 p-4 text-[#3b2414]">
      <section className="grid h-[min(42rem,calc(100%-2rem))] w-[min(74rem,calc(100%-2rem))] grid-rows-[auto_1fr_auto] overflow-hidden rounded-[30px] border-[5px] border-[#6b4424] bg-[#fff4d4] shadow-[0_10px_0_rgba(59,36,20,0.5)]">
        <header className="border-b-4 border-[#d0a263] bg-[#e7c178] px-5 py-4">
          <p className="text-xs font-black tracking-[0.24em] text-[#7a4a25]">大釜</p>
          <h2 className="text-3xl font-black">ミラクル調理</h2>
          <p className="mt-1 text-sm font-bold">
            料理を組み合わせて、新しい料理を生み出します。
          </p>
        </header>

        {step === "intro" ? (
          <div className="flex flex-col items-center justify-center gap-5 p-6 text-center">
            <p className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] px-6 py-5 text-xl font-black">
              ミラクル調理をしますか？
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                className="min-h-12 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-8 text-base font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
                onClick={() => setStep("select")}
              >
                調理する
              </button>
              <button
                type="button"
                className="min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-8 text-base font-black shadow-[0_4px_0_#623716]"
                onClick={close}
              >
                やめる
              </button>
            </div>
          </div>
        ) : null}

        {step === "select" ? (
          <div className="grid min-h-0 gap-4 p-4 md:grid-cols-[1fr_0.9fr]">
            <section className="min-h-0 overflow-y-auto rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
              <h3 className="text-lg font-black">親フードを選んでください</h3>
              <div className="mt-3 grid gap-2">
                {playerSaveData.ownedFoods.map((food) => {
                  const disabledReason = getParentDisabledReason({ food, selectedParentIds });
                  const selected = selectedParentIds.includes(food.instanceId);
                  return (
                    <button
                      key={food.instanceId}
                      type="button"
                      disabled={disabledReason !== null && !selected}
                      onClick={() => toggleParent(food.instanceId)}
                      className={`rounded-[16px] border-2 px-3 py-2 text-left text-sm ${
                        selected
                          ? "border-[#31582f] bg-[#dff0c5]"
                          : "border-[#d0a263] bg-[#fff4d4] disabled:opacity-50"
                      }`}
                    >
                      <span className="flex flex-col gap-1">
                        <FoodSummary food={food} isParty={playerSaveData.partyInstanceIds.includes(food.instanceId)} />
                        {disabledReason && !selected ? (
                          <span className="text-xs font-bold text-[#8d2d1f]">{disabledReason}</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="grid min-h-0 grid-rows-[auto_auto_1fr] gap-3">
              <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
                <h3 className="text-lg font-black">選択中の親フード</h3>
                <div className="mt-2 grid gap-2">
                  {[0, 1, 2].map((index) => {
                    const food = selectedParents[index] ?? null;
                    return (
                      <div key={index} className="rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2 text-sm">
                        {food ? <FoodSummary food={food} isParty={playerSaveData.partyInstanceIds.includes(food.instanceId)} /> : <span className="font-bold text-[#7a4a25]">親{index + 1}</span>}
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="mt-3 rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 py-2 text-xs font-black"
                  onClick={clearParents}
                >
                  すべて外す
                </button>
              </div>

              <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
                <h3 className="text-lg font-black">生まれる可能性のあるフード</h3>
                {candidates.length === 0 ? (
                  <p className="mt-2 rounded-[14px] bg-[#fff0b9] px-3 py-2 text-sm font-bold">{noCandidateMessage}</p>
                ) : null}
                {previewFailureMessage ? (
                  <p className="mt-2 rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-sm font-black text-[#8d2d1f]">{previewFailureMessage}</p>
                ) : null}
              </div>

              <div className="min-h-0 overflow-y-auto rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
                <div className="grid gap-2">
                  {candidates.map((candidate) => {
                    const definition = getFoodDefinition(candidate.resultFoodId);
                    const selected = isSameCandidate(activeCandidate, candidate);
                    return (
                      <button
                        key={`${candidate.kind}:${candidate.resultFoodId}:${candidate.recipeId ?? "none"}`}
                        type="button"
                        className={`rounded-[16px] border-2 px-3 py-2 text-left text-sm ${
                          selected ? "border-[#31582f] bg-[#dff0c5]" : "border-[#d0a263] bg-[#fff4d4]"
                        }`}
                        onClick={() => selectCandidate(candidate)}
                      >
                        <span className="flex flex-col gap-1">
                          <span className="text-base font-black">{definition.name}</span>
                          <span className="text-xs font-bold text-[#7a4a25]">
                            {getMiracleCookingKindLabel(candidate.kind)} / 親{selectedParents.length}体 / {getFoodRankLabel(definition.rank)} / {getFoodSystemLabel(definition.system)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {step === "confirm" && activePreview ? (
          <MiracleCookingPreviewPanel preview={activePreview} ownedFoods={playerSaveData.ownedFoods} />
        ) : null}

        {step === "result" && resultViewModel ? (
          <div className="grid min-h-0 grid-rows-[auto_1fr] overflow-hidden">
            <div className="px-5 pt-4 text-center">
              <p className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] px-6 py-4 text-2xl font-black">
                ミラクル調理、大成功！
              </p>
            </div>
            <MiracleCookingResultPanel result={resultViewModel} />
          </div>
        ) : null}

        <footer className="flex flex-wrap justify-between gap-3 border-t-4 border-[#d0a263] bg-[#fff0b9] px-5 py-4">
          {executionError ? <p className="text-sm font-black text-[#8d2d1f]">{executionError}</p> : <span />}
          <div className="ml-auto flex flex-wrap gap-3">
            {step === "select" ? (
              <>
                <button
                  type="button"
                  className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff8dc] px-5 text-sm font-black shadow-[0_4px_0_#623716]"
                  onClick={close}
                >
                  戻る
                </button>
                <button
                  type="button"
                  disabled={!activePreview}
                  className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:opacity-60"
                  onClick={() => setStep("confirm")}
                >
                  調理する
                </button>
              </>
            ) : null}
            {step === "confirm" ? (
              <>
                <button
                  type="button"
                  disabled={isExecuting || isProcessing}
                  className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff8dc] px-5 text-sm font-black shadow-[0_4px_0_#623716] disabled:opacity-60"
                  onClick={() => setStep("select")}
                >
                  戻る
                </button>
                <button
                  type="button"
                  disabled={!activePreview || isExecuting || hasExecuted || isProcessing}
                  className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:opacity-60"
                  onClick={execute}
                >
                  調理する
                </button>
              </>
            ) : null}
            {step === "result" ? (
              <button
                type="button"
                className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
                onClick={close}
              >
                フードタウンへ戻る
              </button>
            ) : null}
          </div>
        </footer>
      </section>
    </div>
  );
};
