"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import {
  sampleGoldenCookingRules,
  sampleNormalCookingRules,
  sampleRecipeDefinitions,
  sampleSpecialCookingRules,
} from "@/features/cooking/data/recipes";
import {
  createMiracleCookingCandidates,
  type MiracleCookingCandidate,
} from "@/features/cooking/logic/createMiracleCookingCandidates";
import { isSpecialMiracleCookingKind } from "@/features/cooking/logic/miracleCookingDisplayLabels";
import {
  createMiracleCookingResultViewModel,
  type MiracleCookingResultViewModel,
} from "@/features/cooking/logic/createMiracleCookingResultViewModel";
import { MiracleCookingPreviewPanel } from "@/features/cooking/components/MiracleCookingPreviewPanel";
import { MiracleCookingResultPanel } from "@/features/cooking/components/MiracleCookingResultPanel";
import { MiracleCookingSelectionPanel } from "@/features/cooking/components/MiracleCookingSelectionPanel";
import { NormalCookingPanel } from "@/features/cooking/components/NormalCookingPanel";
import { NormalCookingResultPanel } from "@/features/cooking/components/NormalCookingResultPanel";
import { SkillEquipmentEditor } from "@/features/skills/components/SkillEquipmentEditor";
import {
  equipSkillInSlot,
  getKnownSkillIds,
  unequipSkill,
} from "@/features/skills/logic/skillEquipment";
import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import { experienceTables } from "@/features/food/data/experienceTables";
import { foodCatalog } from "@/features/food/data/foods";
import { growthCurves } from "@/features/food/data/growthCurves";
import type { FoodInstance, FoodInstanceId } from "@/features/food/types";
import type { RecipeId, SkillId } from "@/features/game/types/ids";
import { useCookingSoundEffects } from "@/features/cooking/hooks/useCookingSoundEffects";
import { applyNormalCooking } from "@/features/save/logic/applyNormalCooking";
import {
  createMiracleCookingPreview,
  doesMiracleCookingPreviewMatchExecution,
  type CreateMiracleCookingPreviewResult,
  type MiracleCookingPreviewInvalidReason,
} from "@/features/save/logic/createMiracleCookingPreview";
import { executeMiracleCooking } from "@/features/save/logic/executeMiracleCooking";
import type { PlayerSaveData } from "@/features/save/types";

type MiracleCookingStep = "intro" | "select" | "confirm" | "normal-result" | "result";
type CookingMode = "normal" | "miracle" | "skill";

export type MiracleCookingContainerProps = {
  playerSaveData: PlayerSaveData;
  isProcessing?: boolean;
  createNewFoodInstanceId: () => FoodInstanceId;
  createTimestamp: () => string;
  onCancel: () => void;
  onComplete: (nextPlayerSaveData: PlayerSaveData) => void;
  onMiracleCookingModeOpen?: () => void;
  onNormalCookingModeOpen?: () => void;
  onOpenPartyFormation?: () => void;
};

const MAX_PARENT_COUNT = 3;
const MIN_PARENT_LEVEL = 5;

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
  if (selectedParentCount < 2) return "もう1体、素材を選んでください。";
  if (selectedParents.some((food) => food.level < MIN_PARENT_LEVEL)) {
    return "ミラクル調理にはLv.5以上の親フードが必要です。";
  }
  return "この組み合わせから生まれるフードは見つかりませんでした。";
};

const getPreviewFailureMessage = (reason: MiracleCookingPreviewInvalidReason) => {
  if (reason === "food-definition-not-found") return "結果フードの定義が見つかりません。";
  if (reason === "invalid-hero-inheritance") return "主人公を失う組み合わせでは調理できません。";
  if (reason === "invalid-parent-selection") return "親フードの状態をもう一度確認してください。";
  return "この候補は現在の親フードでは調理できません。";
};

const getFoodDefinitionForEquipment = (foodId: FoodInstance["foodId"]) => {
  const foodDefinition = foodCatalog.find((food) => food.id === foodId);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  return foodDefinition;
};

const getFoodInstanceNameForEquipment = (food: FoodInstance) =>
  food.isHero ? food.heroName : getFoodDefinitionForEquipment(food.foodId).name;

const sortMiracleCandidatesForPresentation = (
  candidates: readonly MiracleCookingCandidate[],
): MiracleCookingCandidate[] =>
  [...candidates].sort((left, right) => {
    const leftSpecial = isSpecialMiracleCookingKind(left.kind) ? 0 : 1;
    const rightSpecial = isSpecialMiracleCookingKind(right.kind) ? 0 : 1;
    if (leftSpecial !== rightSpecial) return leftSpecial - rightSpecial;
    return left.resultFoodId.localeCompare(right.resultFoodId);
  });

export const MiracleCookingContainer = ({
  createNewFoodInstanceId,
  createTimestamp,
  isProcessing = false,
  onCancel,
  onComplete,
  onMiracleCookingModeOpen,
  onNormalCookingModeOpen,
  onOpenPartyFormation,
  playerSaveData,
}: MiracleCookingContainerProps) => {
  const [step, setStep] = useState<MiracleCookingStep>("intro");
  const [cookingMode, setCookingMode] = useState<CookingMode | null>(null);
  const [selectedParentIds, setSelectedParentIds] = useState<FoodInstanceId[]>([]);
  const [selectedSkillFoodInstanceId, setSelectedSkillFoodInstanceId] = useState<FoodInstanceId | null>(
    playerSaveData.ownedFoods[0]?.instanceId ?? null,
  );
  const [selectedCandidate, setSelectedCandidate] = useState<MiracleCookingCandidate | null>(null);
  const [selectedNormalRecipeId, setSelectedNormalRecipeId] = useState<RecipeId | null>(null);
  const [normalCookingResultFood, setNormalCookingResultFood] = useState<FoodInstance | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [resultViewModel, setResultViewModel] = useState<MiracleCookingResultViewModel | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [hasExecuted, setHasExecuted] = useState(false);
  const playCookingSoundEffect = useCookingSoundEffects();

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
      return sortMiracleCandidatesForPresentation(createMiracleCookingCandidates({
        parentInstances: selectedParents,
        foodDefinitions: foodCatalog,
        normalCookingRules: sampleNormalCookingRules,
        specialCookingRules: sampleSpecialCookingRules,
        goldenCookingRules: sampleGoldenCookingRules,
      }));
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
      experienceTables,
      growthCurves,
      normalCookingRules: sampleNormalCookingRules,
      specialCookingRules: sampleSpecialCookingRules,
      goldenCookingRules: sampleGoldenCookingRules,
      moveDefinitions: sampleMoveDefinitions,
    });
  }, [activeCandidate, playerSaveData, selectedParentIds]);
  const activePreview = previewResult?.success ? previewResult.preview : null;

  const toggleParent = (instanceId: FoodInstanceId) => {
    if (step !== "select" || cookingMode !== "miracle") return;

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
    if (step !== "select" || cookingMode !== "miracle") return;
    setExecutionError(null);
    setSelectedCandidate(candidate);
  };

  const execute = () => {
    if (!activeCandidate || !activePreview || isExecuting || hasExecuted || isProcessing) return;

    setIsExecuting(true);
    setExecutionError(null);
    playCookingSoundEffect("start");
    try {
      const executionResult = executeMiracleCooking({
        saveData: playerSaveData,
        parentFoodInstanceIds: selectedParentIds,
        candidate: activeCandidate,
        foodDefinitions: foodCatalog,
        experienceTables,
        growthCurves,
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
        parentFoodInstances: selectedParents,
        foodDefinitions: foodCatalog,
        moveDefinitions: sampleMoveDefinitions,
        modifierDefinitions: sampleModifierDefinitions,
      });

      setHasExecuted(true);
      setResultViewModel(nextResultViewModel);
      onComplete(executionResult.nextPlayerSaveData);
      playCookingSoundEffect("success");
      setStep("result");
    } catch {
      setExecutionError("調理に失敗しました。親フードと候補をもう一度確認してください。");
      setStep("select");
    } finally {
      setIsExecuting(false);
    }
  };

  const executeNormalCooking = (recipeId: RecipeId) => {
    if (isExecuting || hasExecuted || isProcessing) return;

    setIsExecuting(true);
    setHasExecuted(true);
    setExecutionError(null);
    setSelectedNormalRecipeId(recipeId);
    setNormalCookingResultFood(null);
    playCookingSoundEffect("start");

    try {
      const result = applyNormalCooking({
        createdAt: createTimestamp(),
        foodDefinitions: foodCatalog,
        newFoodInstanceId: createNewFoodInstanceId(),
        playerSaveData,
        recipeDefinitions: sampleRecipeDefinitions,
        recipeId,
      });

      if (!result.ok) {
        setExecutionError(result.resultMessage);
        setHasExecuted(false);
        return;
      }

      setNormalCookingResultFood(result.createdFoodInstance);
      onComplete(result.nextPlayerSaveData);
      playCookingSoundEffect("reveal");
      setStep("normal-result");
      setHasExecuted(false);
    } catch {
      setExecutionError("通常調理に失敗しました。");
      setHasExecuted(false);
    } finally {
      setIsExecuting(false);
    }
  };

  const updateSkillEquipment = (updateFood: (food: FoodInstance) => FoodInstance) => {
    if (isExecuting || isProcessing) return;
    const nextPlayerSaveData: PlayerSaveData = {
      ...playerSaveData,
      ownedFoods: playerSaveData.ownedFoods.map((food) =>
        food.instanceId === selectedSkillFoodInstanceId ? updateFood(food) : food,
      ),
    };
    onComplete(nextPlayerSaveData);
  };

  const equipSkill = (skillId: SkillId, slotIndex: number) => {
    updateSkillEquipment((food) => ({
      ...food,
      equippedSkillIds: equipSkillInSlot({
        currentEquippedSkillIds: food.equippedSkillIds,
        knownSkillIds: getKnownSkillIds(food),
        skillId,
        slotIndex,
      }),
    }));
  };

  const unequip = (skillId: SkillId) => {
    updateSkillEquipment((food) => ({
      ...food,
      equippedSkillIds: unequipSkill({
        currentEquippedSkillIds: food.equippedSkillIds,
        skillId,
      }),
    }));
  };

  const resetTransientCookingState = () => {
    setCookingMode(null);
    setSelectedParentIds([]);
    setSelectedCandidate(null);
    setSelectedNormalRecipeId(null);
    setNormalCookingResultFood(null);
    setExecutionError(null);
    setResultViewModel(null);
    setHasExecuted(false);
    setStep("intro");
  };

  const close = useCallback(() => {
    if (isExecuting || isProcessing) return;
    resetTransientCookingState();
    onCancel();
  }, [isExecuting, isProcessing, onCancel]);

  const returnToNormalCookingList = useCallback(() => {
    setNormalCookingResultFood(null);
    setSelectedNormalRecipeId(null);
    setStep("select");
  }, []);

  const goBack = useCallback(() => {
    if (isExecuting || isProcessing) return;
    if (step === "intro") {
      close();
      return;
    }
    if (step === "select") {
      setCookingMode(null);
      setSelectedNormalRecipeId(null);
      setExecutionError(null);
      setStep("intro");
      return;
    }
    if (step === "normal-result") {
      returnToNormalCookingList();
      return;
    }
    if (step === "confirm") {
      setStep("select");
      return;
    }
    if (step === "result") {
      resetTransientCookingState();
    }
  }, [close, isExecuting, isProcessing, returnToNormalCookingList, step]);

  const continueCookingFromResult = useCallback(() => {
    resetTransientCookingState();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.key !== "Escape") return;
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
      if (step === "result" || document.querySelector("[data-cooking-overlay='parent-detail']")) return;
      event.preventDefault();
      goBack();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goBack, step]);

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
      <section
        className={`grid grid-rows-[auto_1fr_auto] overflow-hidden rounded-[30px] border-[5px] border-[#6b4424] bg-[#fff4d4] shadow-[0_10px_0_rgba(59,36,20,0.5)] ${
          step === "select" || step === "normal-result" || step === "result"
            ? "h-[min(52rem,calc(100%-1rem))] w-[min(96rem,calc(100%-1rem))]"
            : "h-[min(42rem,calc(100%-2rem))] w-[min(74rem,calc(100%-2rem))]"
        }`}
      >
        <header className="border-b-4 border-[#d0a263] bg-[#e7c178] px-5 py-4">
          <p className="text-xs font-black tracking-[0.24em] text-[#7a4a25]">COOKING</p>
          <h2 className="text-3xl font-black">調理釜</h2>
          <p className="mt-1 text-sm font-bold">
            レシピ調理、ミラクル調理、スキル装備を選べます。
          </p>
        </header>

        {step === "intro" ? (
          <div className="grid min-h-0 gap-5 overflow-y-auto p-6">
            <p className="mx-auto rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] px-6 py-5 text-center text-xl font-black">
              調理釜で何をしますか？
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              <button
                type="button"
                className="group min-h-36 rounded-[22px] border-[3px] border-[#31582f] bg-[#fff9e6] p-5 text-left shadow-[0_5px_0_#31582f] transition hover:-translate-y-0.5 hover:bg-[#f7ffd9] focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#8fbe62]"
                onClick={() => {
                  setCookingMode("normal");
                  setStep("select");
                  onNormalCookingModeOpen?.();
                }}
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-[16px] border-2 border-[#31582f] bg-[#dff0c5] text-xl font-black">N</span>
                  <span>
                    <span className="block text-2xl font-black">通常調理</span>
                    <span className="mt-1 block text-sm font-bold text-[#7a4a25]">
                      レシピから新しいフードを調理します。
                    </span>
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="group relative min-h-36 overflow-hidden rounded-[22px] border-[3px] border-[#7a4a25] bg-[#fff4d4] p-5 text-left shadow-[0_5px_0_#7a4a25] transition hover:-translate-y-0.5 hover:bg-[#fff0b9] focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#e7c178]"
                onClick={() => {
                  setCookingMode("miracle");
                  setStep("select");
                  onMiracleCookingModeOpen?.();
                }}
              >
                <span className="pointer-events-none absolute right-5 top-4 h-10 w-10 rounded-full bg-[#ffe2a8] opacity-80 motion-safe:animate-pulse" />
                <span className="relative flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-[16px] border-2 border-[#7a4a25] bg-[#ffe2a8] text-xl font-black">M</span>
                  <span>
                    <span className="block text-2xl font-black">ミラクル調理</span>
                    <span className="mt-1 block text-sm font-bold text-[#7a4a25]">
                      2体以上の親フードから新しいフードを生み出し、技を受け継ぎます。
                    </span>
                  </span>
                </span>
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                className="min-h-12 rounded-full border-[3px] border-[#31582f] bg-[#fff8dc] px-6 text-sm font-black shadow-[0_4px_0_#31582f]"
                onClick={() => {
                  setCookingMode("skill");
                  setStep("select");
                }}
              >
                スキル装備
              </button>
              {onOpenPartyFormation ? (
                <button
                  type="button"
                  className="min-h-12 rounded-full border-[3px] border-[#31582f] bg-[#fff8dc] px-6 text-sm font-black shadow-[0_4px_0_#31582f]"
                  onClick={onOpenPartyFormation}
                >
                  編成
                </button>
              ) : null}
              <button
                type="button"
                className="min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
                onClick={close}
              >
                やめる
              </button>
            </div>
          </div>
        ) : null}

        {step === "select" && cookingMode === "normal" ? (
          <NormalCookingPanel
            foodDefinitions={foodCatalog}
            isExecuting={isExecuting || hasExecuted || isProcessing}
            onSelectRecipe={executeNormalCooking}
            playerSaveData={playerSaveData}
            recipeDefinitions={sampleRecipeDefinitions}
            selectedRecipeId={selectedNormalRecipeId}
          />
        ) : null}

        {step === "normal-result" && cookingMode === "normal" && normalCookingResultFood ? (
          <NormalCookingResultPanel
            foodDefinitions={foodCatalog}
            foodInstance={normalCookingResultFood}
            onReturnToRecipeList={returnToNormalCookingList}
          />
        ) : null}

        {step === "select" && cookingMode === "miracle" ? (
          <MiracleCookingSelectionPanel
            activeCandidate={activeCandidate}
            candidates={candidates}
            noCandidateMessage={noCandidateMessage}
            onClearParents={clearParents}
            onSelectCandidate={selectCandidate}
            onToggleParent={toggleParent}
            parentDisabledReason={(food) => getParentDisabledReason({ food, selectedParentIds })}
            playerSaveData={playerSaveData}
            previewFailureMessage={previewFailureMessage}
            selectedParentIds={selectedParentIds}
            selectedParents={selectedParents}
          />
        ) : null}

        {step === "select" && cookingMode === "skill" ? (
          <div className="min-h-0 overflow-hidden p-4">
            <SkillEquipmentEditor
              foods={playerSaveData.ownedFoods.map((food) => {
                const definition = getFoodDefinitionForEquipment(food.foodId);
                return {
                  instanceId: food.instanceId,
                  displayName: getFoodInstanceNameForEquipment(food),
                  foodName: definition.name,
                  level: food.level,
                  isParty: playerSaveData.partyInstanceIds.includes(food.instanceId),
                };
              })}
              selectedFood={
                playerSaveData.ownedFoods.find((food) => food.instanceId === selectedSkillFoodInstanceId) ??
                playerSaveData.ownedFoods[0] ??
                null
              }
              selectedFoodName={
                (() => {
                  const food =
                    playerSaveData.ownedFoods.find((candidate) => candidate.instanceId === selectedSkillFoodInstanceId) ??
                    playerSaveData.ownedFoods[0] ??
                    null;
                  return food ? getFoodInstanceNameForEquipment(food) : "";
                })()
              }
              isProcessing={isProcessing || isExecuting}
              onSelectFood={setSelectedSkillFoodInstanceId}
              onEquipSkill={equipSkill}
              onUnequipSkill={unequip}
            />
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
            <MiracleCookingResultPanel
              key={resultViewModel.childFoodInstanceId}
              result={resultViewModel}
              onContinueCooking={continueCookingFromResult}
              onExitKiln={close}
              onOpenPartyFormation={
                onOpenPartyFormation
                  ? () => {
                      resetTransientCookingState();
                      onOpenPartyFormation();
                    }
                  : undefined
              }
            />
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
                  onClick={goBack}
                >
                  戻る
                </button>
                {cookingMode === "miracle" ? (
                  <button
                    type="button"
                    disabled={!activePreview}
                    className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:opacity-60"
                    onClick={() => setStep("confirm")}
                  >
                    調理する
                  </button>
                ) : null}
              </>
            ) : null}
            {step === "confirm" ? (
              <>
                <button
                  type="button"
                  disabled={isExecuting || isProcessing}
                  className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff8dc] px-5 text-sm font-black shadow-[0_4px_0_#623716] disabled:opacity-60"
                  onClick={goBack}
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
            {step === "result" ? null : null}
          </div>
        </footer>
      </section>
    </div>
  );
};
