import type { MoveDefinition } from "@/features/battle/types";
import { getLevelFromExperience } from "@/features/food/logic/experience";
import { getCurrentFoodStats } from "@/features/food/logic/growth";
import { normalizeModifierIds } from "@/features/food/logic/modifier";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import { resolveOwnedFoodDisplayName } from "@/features/food/logic/ownedFoodDisplayName";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import { getSkillDefinition } from "@/features/skills/logic/skillDefinitions";
import type {
  ExperienceTableDefinition,
  FoodInstance,
  FoodInstanceId,
  FoodMasterSkeleton,
  FoodStats,
  GrowthCurveDefinition,
  ModifierDefinition,
} from "@/features/food/types";
import type { ModifierId, MoveId } from "@/features/game/types/ids";

export type OwnedFoodExperienceProgressViewModel = {
  current: number;
  nextLevelExperience: number | null;
  remainingToNextLevel: number | null;
  ratio: number;
};

export type OwnedFoodMoveViewModel = {
  id: MoveId;
  name: string;
};

export type OwnedFoodModifierViewModel = {
  ids: readonly ModifierId[];
  name: string;
  descriptions: readonly string[];
};

export type OwnedFoodListItemViewModel = {
  instanceId: FoodInstanceId;
  displayName: string;
  foodName: string;
  portraitSrc: string;
  level: number;
  modifierName: string;
  isHero: boolean;
  isInParty: boolean;
  isSelected: boolean;
};

export type OwnedFoodDetailViewModel = {
  instanceId: FoodInstanceId;
  displayName: string;
  foodName: string;
  encyclopediaNumber: number;
  portraitSrc: string;
  rankLabel: string;
  systemLabel: string;
  level: number;
  experience: number;
  experienceProgress: OwnedFoodExperienceProgressViewModel;
  baseStats: FoodStats;
  inheritedStatBonuses: FoodStats;
  finalStats: FoodStats;
  moves: readonly OwnedFoodMoveViewModel[];
  activeSkillNames: readonly string[];
  passiveSkillNames: readonly string[];
  equippedSkillNames: readonly string[];
  modifier: OwnedFoodModifierViewModel;
  isHero: boolean;
  isInParty: boolean;
};

export type OwnedFoodListViewModel = {
  foods: readonly OwnedFoodListItemViewModel[];
  detail: OwnedFoodDetailViewModel | null;
};

export type CreateOwnedFoodListViewModelInput = {
  ownedFoods: readonly FoodInstance[];
  partyInstanceIds: readonly FoodInstanceId[];
  heroInstanceId: FoodInstanceId;
  foodDefinitions: readonly FoodMasterSkeleton[];
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[];
  modifierDefinitions: readonly ModifierDefinition[];
  experienceTables: readonly ExperienceTableDefinition[];
  growthCurves: readonly GrowthCurveDefinition[];
  selectedFoodInstanceId: FoodInstanceId | null;
  cursorIndex: number;
};

const NO_MODIFIER_LABEL = "修飾詞なし";

const createMap = <T, K extends PropertyKey>(
  values: readonly T[],
  getKey: (value: T) => K,
  label: string,
) => {
  const map = new Map<K, T>();
  for (const value of values) {
    const key = getKey(value);
    if (map.has(key)) throw new RangeError(`Duplicate ${label}: ${String(key)}.`);
    map.set(key, value);
  }
  return map;
};

const getRequired = <K, V>(map: ReadonlyMap<K, V>, key: K, label: string) => {
  const value = map.get(key);
  if (!value) throw new RangeError(`${label} not found: ${String(key)}.`);
  return value;
};

const createModifierViewModel = (
  modifierIds: readonly ModifierId[],
  modifierDefinitionsById: ReadonlyMap<ModifierId, ModifierDefinition>,
): OwnedFoodModifierViewModel => {
  const normalizedModifierIds = normalizeModifierIds(modifierIds, [...modifierDefinitionsById.values()]);
  if (normalizedModifierIds.length === 0) {
    return {
      ids: [],
      name: NO_MODIFIER_LABEL,
      descriptions: [],
    };
  }

  const modifierDefinitions = normalizedModifierIds.map((modifierId) =>
    getRequired(modifierDefinitionsById, modifierId, "ModifierDefinition"),
  );

  return {
    ids: [...normalizedModifierIds],
    name: modifierDefinitions.map((modifierDefinition) => modifierDefinition.displayName).join(" / "),
    descriptions: modifierDefinitions.map((modifierDefinition) => modifierDefinition.description),
  };
};

const createExperienceProgress = (
  experience: number,
  level: number,
  experienceTable: ExperienceTableDefinition,
): OwnedFoodExperienceProgressViewModel => {
  const nextLevelExperience = experienceTable.cumulativeExperienceByLevel[level] ?? null;
  if (nextLevelExperience === null) {
    return {
      current: experience,
      nextLevelExperience,
      remainingToNextLevel: null,
      ratio: 1,
    };
  }

  const currentLevelExperience = experienceTable.cumulativeExperienceByLevel[Math.max(0, level - 1)] ?? 0;
  const span = Math.max(1, nextLevelExperience - currentLevelExperience);

  return {
    current: experience,
    nextLevelExperience,
    remainingToNextLevel: Math.max(0, nextLevelExperience - experience),
    ratio: Math.min(1, Math.max(0, (experience - currentLevelExperience) / span)),
  };
};

const createMoveViewModels = (
  knownMoveIds: readonly MoveId[],
  moveDefinitionsById: ReadonlyMap<MoveId, Pick<MoveDefinition, "id" | "name">>,
): OwnedFoodMoveViewModel[] =>
  knownMoveIds.map((moveId) => {
    const moveDefinition = getRequired(moveDefinitionsById, moveId, "MoveDefinition");
    return {
      id: moveDefinition.id,
      name: moveDefinition.name,
    };
  });

export const createOwnedFoodListViewModel = ({
  cursorIndex,
  experienceTables,
  foodDefinitions,
  growthCurves,
  heroInstanceId,
  modifierDefinitions,
  moveDefinitions,
  ownedFoods,
  partyInstanceIds,
  selectedFoodInstanceId,
}: CreateOwnedFoodListViewModelInput): OwnedFoodListViewModel => {
  const foodDefinitionsById = createMap(foodDefinitions, (foodDefinition) => foodDefinition.id, "FoodDefinition");
  const moveDefinitionsById = createMap(moveDefinitions, (moveDefinition) => moveDefinition.id, "MoveDefinition");
  const modifierDefinitionsById = createMap(
    modifierDefinitions,
    (modifierDefinition) => modifierDefinition.id,
    "ModifierDefinition",
  );
  const experienceTablesById = createMap(
    experienceTables,
    (experienceTable) => experienceTable.id,
    "ExperienceTableDefinition",
  );
  const growthCurvesById = createMap(growthCurves, (growthCurve) => growthCurve.id, "GrowthCurveDefinition");
  const partyInstanceIdSet = new Set(partyInstanceIds);

  const foods = ownedFoods.map((foodInstance, index) => {
    const foodDefinition = getRequired(foodDefinitionsById, foodInstance.foodId, "FoodDefinition");
    const displayName = resolveOwnedFoodDisplayName({
      foodDefinition,
      foodInstance,
      modifierDefinitions: [...modifierDefinitionsById.values()],
    });
    const modifier = createModifierViewModel(foodInstance.modifierIds, modifierDefinitionsById);
    const portrait = resolveFoodPortrait(foodDefinition.id, foodDefinition.name);

    return {
      instanceId: foodInstance.instanceId,
      displayName,
      foodName: foodDefinition.name,
      portraitSrc: portrait.portraitSrc,
      level: foodInstance.level,
      modifierName: modifier.name,
      isHero: foodInstance.instanceId === heroInstanceId && foodInstance.isHero === true,
      isInParty: partyInstanceIdSet.has(foodInstance.instanceId),
      isSelected: selectedFoodInstanceId === foodInstance.instanceId || (!selectedFoodInstanceId && cursorIndex === index),
    };
  });

  const selectedFoodInstance =
    (selectedFoodInstanceId
      ? ownedFoods.find((foodInstance) => foodInstance.instanceId === selectedFoodInstanceId)
      : ownedFoods[0]) ?? null;

  if (!selectedFoodInstance) {
    return {
      foods,
      detail: null,
    };
  }

  const selectedFoodDefinition = getRequired(foodDefinitionsById, selectedFoodInstance.foodId, "FoodDefinition");
  const selectedPortrait = resolveFoodPortrait(selectedFoodDefinition.id, selectedFoodDefinition.name);
  const experienceTable = getRequired(
    experienceTablesById,
    selectedFoodDefinition.experienceTableId,
    "ExperienceTableDefinition",
  );
  const growthCurve = getRequired(growthCurvesById, selectedFoodDefinition.growthCurveId, "GrowthCurveDefinition");
  const level = getLevelFromExperience(selectedFoodInstance, experienceTable);
  const finalStats = getCurrentFoodStats(selectedFoodDefinition, selectedFoodInstance, experienceTable, growthCurve);
  const modifier = createModifierViewModel(selectedFoodInstance.modifierIds, modifierDefinitionsById);

  return {
    foods,
    detail: {
      instanceId: selectedFoodInstance.instanceId,
      displayName: resolveOwnedFoodDisplayName({
        foodDefinition: selectedFoodDefinition,
        foodInstance: selectedFoodInstance,
        modifierDefinitions: [...modifierDefinitionsById.values()],
      }),
      foodName: selectedFoodDefinition.name,
      encyclopediaNumber: selectedFoodDefinition.encyclopediaNo,
      portraitSrc: selectedPortrait.portraitSrc,
      rankLabel: getFoodRankLabel(selectedFoodDefinition.rank),
      systemLabel: getFoodSystemLabel(selectedFoodDefinition.system),
      level,
      experience: selectedFoodInstance.experience,
      experienceProgress: createExperienceProgress(selectedFoodInstance.experience, level, experienceTable),
      baseStats: { ...selectedFoodDefinition.baseStats },
      inheritedStatBonuses: { ...selectedFoodInstance.inheritedStatBonuses },
      finalStats,
      moves: createMoveViewModels(selectedFoodInstance.knownMoveIds, moveDefinitionsById),
      activeSkillNames: selectedFoodInstance.knownMoveIds.map((skillId) => getSkillDefinition(skillId)?.name ?? getRequired(moveDefinitionsById, skillId, "MoveDefinition").name),
      passiveSkillNames: (selectedFoodInstance.knownBenefitIds ?? []).map((skillId) => getSkillDefinition(skillId)?.name ?? "不明な恩恵"),
      equippedSkillNames: (selectedFoodInstance.equippedSkillIds ?? []).map((skillId) => getSkillDefinition(skillId)?.name ?? "不明なSkill"),
      modifier,
      isHero: selectedFoodInstance.instanceId === heroInstanceId && selectedFoodInstance.isHero === true,
      isInParty: partyInstanceIdSet.has(selectedFoodInstance.instanceId),
    },
  };
};
