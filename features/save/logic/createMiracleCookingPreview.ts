import type { MiracleCookingCandidate } from "@/features/cooking/logic/createMiracleCookingCandidates";
import { createMiracleCookingInheritanceResult } from "@/features/cooking/logic/createMiracleCookingInheritanceResult";
import type { MiracleCookingKind } from "@/features/cooking/types";
import type {
  ExperienceTableDefinition,
  FoodId,
  FoodInstanceId,
  FoodMasterSkeleton,
  FoodStats,
  GrowthCurveDefinition,
} from "@/features/food/types";
import { getCurrentFoodStats } from "@/features/food/logic/growth";
import { getMiracleGenerationStatBonus } from "@/features/food/logic/statBonusMasters";
import type { MoveId } from "@/features/game/types/ids";
import {
  createMiracleCookingPartyUpdatePreview,
  type MiracleCookingPartyUpdatePreview,
} from "@/features/save/logic/applyMiracleCookingResult";
import {
  type MiracleCookingExecutionResult,
  validateMiracleCookingExecution,
} from "@/features/save/logic/executeMiracleCooking";
import { createMiracleCookingInheritance } from "@/features/save/logic/createMiracleCookingInheritance";
import type { PlayerSaveData } from "@/features/save/types";
import type {
  GoldenCookingRule,
  NormalCookingRule,
  SpecialCookingRule,
} from "@/features/cooking/types";

export type MiracleCookingPreviewParent = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  level: number;
  isHero: boolean;
  isInParty: boolean;
};

export type MiracleCookingPreviewChild = {
  foodId: FoodId;
  level: 1;
  experience: 0;
  baseStats: FoodStats;
  inheritedStatBonuses: FoodStats;
  progressionStatBonuses: FoodStats;
  foodSystemStatBonuses: FoodStats;
  miracleGenerationStatBonuses: FoodStats;
  modifierStatBonuses: FoodStats;
  totalStats: FoodStats;
  miracleCookingCount: number;
  willBeHero: boolean;
  heroName: string | null;
};

export type MiracleCookingPreview = {
  kind: MiracleCookingKind;
  resultFoodId: FoodId;
  resultLevel: 1;
  resultExperience: 0;
  baseStats: FoodStats;
  inheritedStatBonuses: FoodStats;
  progressionStatBonuses: FoodStats;
  foodSystemStatBonuses: FoodStats;
  miracleGenerationStatBonuses: FoodStats;
  modifierStatBonuses: FoodStats;
  totalStats: FoodStats;
  consumedParents: readonly MiracleCookingPreviewParent[];
  willInheritHeroIdentity: boolean;
  child: MiracleCookingPreviewChild;
  partyPreview: MiracleCookingPartyUpdatePreview;
};

export type MiracleCookingPreviewInvalidReason =
  | "candidate-no-longer-available"
  | "food-definition-not-found"
  | "invalid-parent-selection"
  | "invalid-hero-inheritance";

export type CreateMiracleCookingPreviewResult =
  | {
      success: true;
      preview: MiracleCookingPreview;
    }
  | {
      success: false;
      reason: MiracleCookingPreviewInvalidReason;
    };

export type CreateMiracleCookingPreviewInput = {
  saveData: PlayerSaveData;
  parentFoodInstanceIds: readonly FoodInstanceId[];
  candidate: MiracleCookingCandidate;
  foodDefinitions: readonly FoodMasterSkeleton[];
  experienceTables: readonly ExperienceTableDefinition[];
  growthCurves: readonly GrowthCurveDefinition[];
  normalCookingRules: readonly NormalCookingRule[];
  specialCookingRules: readonly SpecialCookingRule[];
  goldenCookingRules: readonly GoldenCookingRule[];
  moveDefinitions: readonly { id: MoveId }[];
};

const statKeys = ["hp", "attack", "defense", "sp"] as const;

const zeroStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const areStatsEqual = (left: FoodStats, right: FoodStats): boolean =>
  statKeys.every((stat) => left[stat] === right[stat]);

const createExpectedPartyIdsFromPreview = (
  preview: MiracleCookingPreview,
  childInstanceId: FoodInstanceId,
) =>
  preview.partyPreview.nextPartySlots.flatMap((slot) => {
    if (slot.type === "food") return [slot.instanceId];
    if (slot.type === "child") return [childInstanceId];
    return [];
  });

const getPreviewFailureReason = (error: unknown): MiracleCookingPreviewInvalidReason => {
  if (!(error instanceof RangeError)) return "candidate-no-longer-available";
  if (error.message.includes("FoodDefinition not found")) return "food-definition-not-found";
  if (error.message.includes("Hero") || error.message.includes("hero")) return "invalid-hero-inheritance";
  return "invalid-parent-selection";
};

export const createMiracleCookingPreview = ({
  candidate,
  experienceTables,
  foodDefinitions,
  goldenCookingRules,
  growthCurves,
  moveDefinitions,
  normalCookingRules,
  parentFoodInstanceIds,
  saveData,
  specialCookingRules,
}: CreateMiracleCookingPreviewInput): CreateMiracleCookingPreviewResult => {
  try {
    validateMiracleCookingExecution({
      candidate,
      experienceTables,
      foodDefinitions,
      goldenCookingRules,
      growthCurves,
      normalCookingRules,
      parentFoodInstanceIds,
      saveData,
      specialCookingRules,
    });

    const parentInstances = parentFoodInstanceIds.map((instanceId) => {
      const parent = saveData.ownedFoods.find((food) => food.instanceId === instanceId);
      if (!parent) throw new RangeError(`Miracle cooking parent not found: ${instanceId}.`);
      return parent;
    });
    const resultDefinition = foodDefinitions.find((food) => food.id === candidate.resultFoodId);
    if (!resultDefinition) {
      throw new RangeError(`FoodDefinition not found: ${candidate.resultFoodId}.`);
    }
    const inheritanceResult = createMiracleCookingInheritanceResult({
      childDefinition: resultDefinition,
      moveDefinitions,
      parentInstances,
    });
    const miracleCookingInheritance = createMiracleCookingInheritance({
      experienceTables,
      foodDefinitions,
      growthCurves,
      parentInstances,
    });
    const heroInheritanceResult = miracleCookingInheritance.hero;
    const willInheritHeroIdentity = heroInheritanceResult.willInheritHeroIdentity;
    const baseStats = { ...resultDefinition.baseStats };
    const inheritedStatBonuses = { ...miracleCookingInheritance.stats.inheritedBonuses };
    const foodSystemStatBonuses = { ...miracleCookingInheritance.stats.foodSystemBonuses };
    const miracleCookingCount = inheritanceResult.miracleCookingCount;
    const miracleGenerationStatBonuses = getMiracleGenerationStatBonus(miracleCookingCount);
    const modifierStatBonuses = zeroStats();
    const progressionStatBonuses = zeroStats();
    const totalStats = getCurrentFoodStats(
      resultDefinition,
      {
        experience: 0,
        progressionStatBonuses,
        inheritedStatBonuses,
        foodSystemStatBonuses,
        miracleCookingCount,
      },
      experienceTables.find((table) => table.id === resultDefinition.experienceTableId) ??
        (() => {
          throw new RangeError(`ExperienceTable not found: ${String(resultDefinition.experienceTableId)}.`);
        })(),
      growthCurves.find((curve) => curve.id === resultDefinition.growthCurveId) ??
        (() => {
          throw new RangeError(`GrowthCurve not found: ${String(resultDefinition.growthCurveId)}.`);
        })(),
    );

    return {
      success: true,
      preview: {
        kind: candidate.kind,
        resultFoodId: candidate.resultFoodId,
        resultLevel: 1,
        resultExperience: 0,
        baseStats,
        inheritedStatBonuses,
        progressionStatBonuses,
        foodSystemStatBonuses,
        miracleGenerationStatBonuses,
        modifierStatBonuses,
        totalStats,
        consumedParents: parentInstances.map((parent) => ({
          instanceId: parent.instanceId,
          foodId: parent.foodId,
          level: parent.level,
          isHero: parent.isHero === true,
          isInParty: saveData.partyInstanceIds.includes(parent.instanceId),
        })),
        willInheritHeroIdentity,
        child: {
          foodId: candidate.resultFoodId,
          level: 1,
          experience: 0,
          baseStats,
          inheritedStatBonuses,
          progressionStatBonuses,
          foodSystemStatBonuses,
          miracleGenerationStatBonuses,
          modifierStatBonuses,
          totalStats,
          miracleCookingCount,
          willBeHero: willInheritHeroIdentity,
          heroName: heroInheritanceResult.willInheritHeroIdentity
            ? heroInheritanceResult.heroName
            : null,
        },
        partyPreview: createMiracleCookingPartyUpdatePreview({
          childFoodId: candidate.resultFoodId,
          childIsHero: willInheritHeroIdentity,
          parentFoodInstanceIds,
          saveData,
        }),
      },
    };
  } catch (error) {
    return {
      success: false,
      reason: getPreviewFailureReason(error),
    };
  }
};

export const doesMiracleCookingPreviewMatchExecution = ({
  executionResult,
  preview,
}: {
  preview: MiracleCookingPreview;
  executionResult: MiracleCookingExecutionResult;
}): boolean => {
  const child = executionResult.childFoodInstance;
  const expectedPartyIds = createExpectedPartyIdsFromPreview(preview, child.instanceId);

  return (
    preview.resultFoodId === child.foodId &&
    preview.resultLevel === child.level &&
    preview.resultExperience === child.experience &&
    areStatsEqual(preview.baseStats, child.stats) &&
    areStatsEqual(preview.inheritedStatBonuses, child.inheritedStatBonuses) &&
    areStatsEqual(preview.progressionStatBonuses, child.progressionStatBonuses) &&
    areStatsEqual(preview.foodSystemStatBonuses, child.foodSystemStatBonuses) &&
    preview.willInheritHeroIdentity === (child.isHero === true) &&
    expectedPartyIds.join(",") === executionResult.nextPlayerSaveData.partyInstanceIds.join(",")
  );
};
