import type { BattleEnemyInput, BattlePartyIndex, EnemyBattleScaling } from "@/features/battle/types";
import type { BattleDefinition } from "@/features/battle/logic/battleSession";
import { foodCatalog } from "@/features/food/data/foods";
import { experienceTables } from "@/features/food/data/experienceTables";
import { growthCurves } from "@/features/food/data/growthCurves";
import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import type {
  ExperienceTableDefinition,
  FoodInstance,
  FoodMasterSkeleton,
  FoodStats,
  GrowthCurveDefinition,
  ModifierDefinition,
  FoodAttribute,
} from "@/features/food/types";
import { getLevelFromExperience } from "@/features/food/logic/experience";
import { getCurrentFoodStats } from "@/features/food/logic/growth";
import { formatFoodInstanceName } from "@/features/food/logic/modifier";
import type { FoodId, SkillId } from "@/features/game/types/ids";
import { foodId, foodInstanceId, skillId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import {
  getRealtimeSkillDefinition,
} from "@/features/battle-realtime/data/realtimeMoves";
import { resolveLegacySkillIdAlias } from "@/features/skills/logic/legacySkillIdMapping";
import type { RealtimeBattleCombatantInput } from "@/features/battle-realtime/logic/realtimeBattleState";
import type { PlayerSaveData } from "@/features/save/types";

export type RealtimeProductionBattleInput = {
  battleId: string;
  battleType: "normal" | "boss";
  playerParty: readonly FoodInstance[];
  enemyParty: readonly RealtimeProductionEnemyInput[];
};

export type RealtimeProductionEnemyInput = BattleEnemyInput & {
  equippedSkillIds?: readonly SkillId[];
};

export type RealtimeProductionAdapterOptions = {
  foodDefinitions?: readonly RealtimeProductionFoodDefinition[];
  modifierDefinitions?: readonly ModifierDefinition[];
  experienceTableDefinitions?: readonly ExperienceTableDefinition[];
  growthCurveDefinitions?: readonly GrowthCurveDefinition[];
};

export type RealtimeProductionFoodDefinition = Pick<
  FoodMasterSkeleton,
  "id" | "name" | "system" | "rank" | "baseStats" | "maxStats" | "experienceTableId" | "growthCurveId"
> & {
  attributes?: readonly FoodAttribute[];
};

type CombatantSource = Pick<
  FoodInstance,
  | "instanceId"
  | "foodId"
  | "experience"
  | "progressionStatBonuses"
  | "inheritedStatBonuses"
  | "foodSystemStatBonuses"
  | "miracleCookingCount"
  | "modifierIds"
  | "isHero"
> & {
  battleScaling?: EnemyBattleScaling;
  equippedSkillIds?: readonly SkillId[];
};

const MAX_BATTLE_PARTY_SIZE = 3;

const zeroStats = (): FoodStats => ({ hp: 0, attack: 0, defense: 0, sp: 0 });

const getPlayerBattleParty = (saveData: PlayerSaveData) => {
  const ownedFoodsById = new Map(saveData.ownedFoods.map((food) => [food.instanceId, food]));
  return saveData.partyInstanceIds.map((instanceId) => {
    const foodInstance = ownedFoodsById.get(instanceId);
    if (!foodInstance) throw new RangeError(`Party FoodInstance not found in save data: ${String(instanceId)}.`);
    return foodInstance;
  });
};

export const createRealtimeProductionBattleInputFromBattleDefinition = ({
  battleDefinition,
  battleId,
  saveData,
}: {
  battleDefinition: BattleDefinition;
  battleId: string;
  saveData: PlayerSaveData;
}): RealtimeProductionBattleInput => ({
  battleId,
  battleType: battleDefinition.battleStateType,
  enemyParty: battleDefinition.enemyParty,
  playerParty: getPlayerBattleParty(saveData),
});

const getRequired = <Key, Value>(map: ReadonlyMap<Key, Value>, key: Key, label: string): Value => {
  const value = map.get(key);
  if (!value) throw new RangeError(`${label} not found: ${String(key)}.`);
  return value;
};

const toPartyIndex = (index: number): BattlePartyIndex => {
  if (index < 0 || index >= MAX_BATTLE_PARTY_SIZE) {
    throw new RangeError(`Invalid realtime production party index: ${index}.`);
  }
  return index as BattlePartyIndex;
};

const normalizeFormalSkillIds = ({
  equippedSkillIds,
  side,
}: {
  equippedSkillIds: readonly SkillId[] | undefined;
  side: "player" | "enemy";
}) => {
  const seen = new Set<SkillId>();
  const formalSkillIds: SkillId[] = [];
  for (const candidate of equippedSkillIds ?? []) {
    const normalizedCandidate = side === "player" ? resolveLegacySkillIdAlias(candidate) : candidate;
    if (seen.has(normalizedCandidate)) continue;
    const skill = getRealtimeSkillDefinition(normalizedCandidate);
    if (!skill) continue;
    if (side === "enemy" && (skill as { source?: string }).source !== "common" && (skill as { source?: string }).source !== "unique") continue;
    seen.add(normalizedCandidate);
    formalSkillIds.push(normalizedCandidate);
    if (formalSkillIds.length >= 4) break;
  }
  return formalSkillIds;
};

const getBattleScalingMultiplier = (
  scaling: EnemyBattleScaling | undefined,
  key: keyof EnemyBattleScaling,
) => {
  const multiplier = scaling?.[key] ?? 1;
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    throw new RangeError(`Enemy battle scaling ${key} must be a finite positive number: ${String(multiplier)}.`);
  }
  return multiplier;
};

const scaleBattleStat = (value: number, multiplier: number, minimum: number) =>
  Math.max(minimum, Math.round(value * multiplier));

const toRealtimeCombatantInput = ({
  foodDefinitionsById,
  experienceTablesById,
  growthCurvesById,
  modifierDefinitions,
  partyIndex,
  side,
  source,
}: {
  foodDefinitionsById: ReadonlyMap<FoodId, RealtimeProductionFoodDefinition>;
  experienceTablesById: ReadonlyMap<ExperienceTableDefinition["id"], ExperienceTableDefinition>;
  growthCurvesById: ReadonlyMap<GrowthCurveDefinition["id"], GrowthCurveDefinition>;
  modifierDefinitions: readonly ModifierDefinition[];
  side: "player" | "enemy";
  partyIndex: BattlePartyIndex;
  source: CombatantSource;
}): RealtimeBattleCombatantInput => {
  const foodDefinition = getRequired(foodDefinitionsById, source.foodId, "FoodDefinition");
  const experienceTable = getRequired(experienceTablesById, foodDefinition.experienceTableId, "ExperienceTableDefinition");
  const growthCurve = getRequired(growthCurvesById, foodDefinition.growthCurveId, "GrowthCurveDefinition");
  const stats = getCurrentFoodStats(
    foodDefinition,
    {
      ...source,
      modifierDefinitions,
    },
    experienceTable,
    growthCurve,
  );
  const portrait = resolveFoodPortrait(foodDefinition.id, foodDefinition.name);
  const enemyBattleScaling = side === "enemy" ? source.battleScaling : undefined;
  const maxHp = scaleBattleStat(stats.hp, getBattleScalingMultiplier(enemyBattleScaling, "maxHpMultiplier"), 1);
  const maxSp = scaleBattleStat(stats.sp, getBattleScalingMultiplier(enemyBattleScaling, "maxSpMultiplier"), 0);
  const attack = scaleBattleStat(stats.attack, getBattleScalingMultiplier(enemyBattleScaling, "attackMultiplier"), 1);
  const defense = scaleBattleStat(stats.defense, getBattleScalingMultiplier(enemyBattleScaling, "defenseMultiplier"), 1);

  return {
    instanceId: source.instanceId,
    foodId: source.foodId,
    isHero: source.isHero,
    foodSystem: foodDefinition.system,
    foodRank: foodDefinition.rank,
    attributes: foodDefinition.attributes ?? [],
    side,
    partyIndex,
    name: formatFoodInstanceName({
      baseName: foodDefinition.name,
      modifierDefinitions,
      modifierIds: source.modifierIds,
    }),
    spritePath: portrait.portraitSrc,
    level: getLevelFromExperience(source, experienceTable),
    maxHp,
    currentHp: maxHp,
    maxSp,
    currentSp: maxSp,
    attack,
    defense,
    equippedSkillIds: normalizeFormalSkillIds({
      equippedSkillIds: source.equippedSkillIds,
      side,
    }),
    statStages: {
      attack: { stage: 0 },
      defense: { stage: 0 },
    },
  };
};

export const createRealtimeProductionCombatants = (
  input: RealtimeProductionBattleInput,
  {
    experienceTableDefinitions = experienceTables,
    foodDefinitions = foodCatalog,
    growthCurveDefinitions = growthCurves,
    modifierDefinitions = sampleModifierDefinitions,
  }: RealtimeProductionAdapterOptions = {},
): RealtimeBattleCombatantInput[] => {
  const playerParty = input.playerParty.slice(0, MAX_BATTLE_PARTY_SIZE);
  const enemyParty = input.enemyParty.slice(0, MAX_BATTLE_PARTY_SIZE);
  if (playerParty.length < 1 || enemyParty.length < 1) {
    throw new RangeError("Realtime production battle requires at least one player and one enemy combatant.");
  }

  const foodDefinitionsById = new Map(foodDefinitions.map((food) => [food.id, food]));
  const experienceTablesById = new Map(experienceTableDefinitions.map((table) => [table.id, table]));
  const growthCurvesById = new Map(growthCurveDefinitions.map((curve) => [curve.id, curve]));

  return [
    ...playerParty.map((foodInstance, index) =>
      toRealtimeCombatantInput({
        foodDefinitionsById,
        experienceTablesById,
        growthCurvesById,
        modifierDefinitions,
        partyIndex: toPartyIndex(index),
        side: "player",
        source: foodInstance,
      }),
    ),
    ...enemyParty.map((enemy, index) =>
      toRealtimeCombatantInput({
        foodDefinitionsById,
        experienceTablesById,
        growthCurvesById,
        modifierDefinitions,
        partyIndex: toPartyIndex(index),
        side: "enemy",
        source: {
          instanceId: enemy.instanceId,
          foodId: enemy.foodId,
          experience: enemy.experience,
          progressionStatBonuses: enemy.progressionStatBonuses ?? zeroStats(),
          inheritedStatBonuses: enemy.inheritedStatBonuses,
          foodSystemStatBonuses: enemy.foodSystemStatBonuses ?? zeroStats(),
          battleScaling: enemy.battleScaling,
          miracleCookingCount: enemy.miracleCookingCount ?? 0,
          modifierIds: enemy.modifierIds ?? [],
          equippedSkillIds: enemy.equippedSkillIds,
        },
      }),
    ),
  ];
};

const createDevFoodInstance = ({
  experience,
  foodIdValue,
  instanceIdValue,
  skillIds,
}: {
  experience: number;
  foodIdValue: string;
  instanceIdValue: string;
  skillIds: readonly string[];
}): FoodInstance => {
  const definition = foodCatalog.find((food) => food.id === foodId(foodIdValue));
  if (!definition) throw new RangeError(`Dev FoodDefinition not found: ${foodIdValue}.`);
  return {
    instanceId: foodInstanceId(instanceIdValue),
    foodId: definition.id,
    level: 1,
    experience,
    stats: definition.baseStats,
    progressionStatBonuses: zeroStats(),
    inheritedStatBonuses: zeroStats(),
    foodSystemStatBonuses: zeroStats(),
    knownMoveIds: [],
    knownBenefitIds: skillIds.map(skillId),
    equippedSkillIds: skillIds.map(skillId),
    modifierIds: [],
    miracleCookingCount: 0,
    parentInstanceIds: [],
    createdAt: "2026-08-22T00:00:00.000Z",
  };
};

export const createDevRealtimeProductionBattleInput = (
  scenario: "one-vs-one" | "three-vs-one" | "three-vs-three" | "passive-heavy" = "three-vs-three",
): RealtimeProductionBattleInput => {
  const playerParty = [
    createDevFoodInstance({
      foodIdValue: "food_egg",
      instanceIdValue: "prod-player-1",
      experience: 580,
      skillIds: ["common_079", "common_216", "common_219", "common_230"],
    }),
    createDevFoodInstance({
      foodIdValue: "food_bread",
      instanceIdValue: "prod-player-2",
      experience: 580,
      skillIds: ["common_001", "common_002", "common_005", "common_006"],
    }),
    createDevFoodInstance({
      foodIdValue: "food_curry",
      instanceIdValue: "prod-player-3",
      experience: 772,
      skillIds: ["common_007", "common_010", "common_011", "common_012"],
    }),
  ];
  const passiveHeavyParty = [
    createDevFoodInstance({
      foodIdValue: "food_pudding",
      instanceIdValue: "prod-player-1",
      experience: 772,
      skillIds: ["common_214", "common_221", "common_227", "common_230"],
    }),
  ];
  const enemyParty: RealtimeProductionEnemyInput[] = [
    {
      instanceId: foodInstanceId("prod-enemy-1"),
      foodId: foodId("food_toast"),
      experience: 580,
      inheritedStatBonuses: scenario === "three-vs-one" ? { hp: 80, attack: 12, defense: 12, sp: 20 } : zeroStats(),
      knownMoveIds: [],
      equippedSkillIds: ["common_001", "common_002", "common_003", "common_004"].map(skillId),
    },
    {
      instanceId: foodInstanceId("prod-enemy-2"),
      foodId: foodId("food_udon"),
      experience: 772,
      inheritedStatBonuses: zeroStats(),
      knownMoveIds: [],
      equippedSkillIds: ["common_022", "common_023", "common_024", "common_025"].map(skillId),
    },
    {
      instanceId: foodInstanceId("prod-enemy-3"),
      foodId: foodId("food_vegetables"),
      experience: 580,
      inheritedStatBonuses: zeroStats(),
      knownMoveIds: [],
      equippedSkillIds: ["common_046", "common_047", "common_048", "common_049"].map(skillId),
    },
  ];

  return {
    battleId: `dev-realtime-production-${scenario}`,
    battleType: scenario === "three-vs-one" ? "boss" : "normal",
    playerParty: scenario === "passive-heavy"
      ? passiveHeavyParty
      : scenario === "one-vs-one"
        ? playerParty.slice(0, 1)
        : playerParty,
    enemyParty: scenario === "one-vs-one" || scenario === "three-vs-one" ? enemyParty.slice(0, 1) : enemyParty,
  };
};
