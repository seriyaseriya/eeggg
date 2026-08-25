import type {
  BattleCombatantState,
  BattleEnemyInput,
  BattlePartyIndex,
  BattleSide,
  BattleState,
  BattleType,
  MoveDefinition,
} from "@/features/battle/types";
import type {
  ExperienceTableDefinition,
  FoodAttribute,
  FoodDefinition,
  FoodInstance,
  GrowthCurveDefinition,
  ModifierDefinition,
} from "@/features/food/types";
import type { FoodId, FoodInstanceId, MoveId } from "@/features/game/types/ids";
import { getLevelFromExperience } from "@/features/food/logic/experience";
import { getCurrentFoodStats } from "@/features/food/logic/growth";
import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import { formatFoodInstanceName } from "@/features/food/logic/modifier";

export type BattleFoodDefinitionInput = Pick<
  FoodDefinition,
  "id" | "name" | "spritePath" | "baseStats" | "maxStats" | "experienceTableId" | "growthCurveId" | "levelRewards"
> & {
  attributes?: readonly FoodAttribute[];
};

export type CreateBattleStateInput = {
  battleId: string;
  battleType: BattleType;
  firstSide: BattleSide;
  playerParty: readonly FoodInstance[];
  enemyParty: readonly BattleEnemyInput[];
  foodDefinitions: readonly BattleFoodDefinitionInput[];
  moveDefinitions: readonly MoveDefinition[];
  modifierDefinitions?: readonly ModifierDefinition[];
  experienceTables: readonly ExperienceTableDefinition[];
  growthCurves: readonly GrowthCurveDefinition[];
};

type CombatantSource = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  experience: number;
  progressionStatBonuses?: FoodInstance["progressionStatBonuses"];
  inheritedStatBonuses: FoodInstance["inheritedStatBonuses"];
  foodSystemStatBonuses?: FoodInstance["foodSystemStatBonuses"];
  miracleCookingCount?: FoodInstance["miracleCookingCount"];
  modifierIds?: FoodInstance["modifierIds"];
  knownMoveIds: MoveId[];
};

const MAX_BATTLE_PARTY_SIZE = 3;
const INITIAL_BATTLE_TURN_NUMBER = 1;

const isBlank = (value: string) => value.trim().length === 0;

const assertNonBlankString = (value: string, label: string) => {
  if (isBlank(value)) {
    throw new RangeError(`${label} must not be blank.`);
  }
};

const assertBattlePartySize = (partyLength: number, label: string) => {
  if (partyLength < 1 || partyLength > MAX_BATTLE_PARTY_SIZE) {
    throw new RangeError(`${label} must contain 1 to ${MAX_BATTLE_PARTY_SIZE} combatants.`);
  }
};

const assertValidInteger = (value: number, label: string, minimum: number) => {
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError(`${label} must be an integer greater than or equal to ${minimum}.`);
  }
};

const createDuplicateIdSet = (ids: readonly FoodInstanceId[]) => {
  const seen = new Set<FoodInstanceId>();
  const duplicates = new Set<FoodInstanceId>();

  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }

  return duplicates;
};

const assertNoDuplicateIds = (ids: readonly FoodInstanceId[], label: string) => {
  const duplicates = createDuplicateIdSet(ids);
  if (duplicates.size > 0) {
    throw new RangeError(`${label} contains duplicate combatant ids: ${[...duplicates].join(", ")}.`);
  }
};

const assertKnownMoveIds = (
  knownMoveIds: readonly MoveId[],
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
  combatantId: FoodInstanceId,
) => {
  for (const moveId of knownMoveIds) {
    if (!moveDefinitionsById.has(moveId)) {
      throw new RangeError(`Unknown MoveId for combatant ${combatantId}: ${moveId}.`);
    }
  }
};

const VALID_FOOD_ATTRIBUTES = new Set<FoodAttribute>(["heat", "cold", "grass"]);

const copyFoodAttributes = (attributes: readonly FoodAttribute[] | undefined, foodIdValue: FoodId) => {
  if (attributes === undefined) return [];

  const copiedAttributes: FoodAttribute[] = [];
  const seenAttributes = new Set<FoodAttribute>();

  for (const [index, attribute] of attributes.entries()) {
    if (!VALID_FOOD_ATTRIBUTES.has(attribute)) {
      throw new RangeError(`Invalid FoodAttribute for ${String(foodIdValue)} at attributes[${index}].`);
    }

    if (seenAttributes.has(attribute)) {
      throw new RangeError(`Duplicate FoodAttribute for ${String(foodIdValue)}: ${attribute}.`);
    }

    seenAttributes.add(attribute);
    copiedAttributes.push(attribute);
  }

  return copiedAttributes;
};

const getRequiredValue = <Key, Value>(
  map: ReadonlyMap<Key, Value>,
  key: Key,
  label: string,
): Value => {
  const value = map.get(key);
  if (!value) {
    throw new RangeError(`${label} not found: ${String(key)}.`);
  }

  return value;
};

const toPartyIndex = (index: number): BattlePartyIndex => {
  if (index < 0 || index >= MAX_BATTLE_PARTY_SIZE) {
    throw new RangeError(`Invalid battle party index: ${index}.`);
  }

  return index as BattlePartyIndex;
};

const createCombatantState = ({
  source,
  side,
  partyIndex,
  foodDefinitionsById,
  moveDefinitionsById,
  modifierDefinitions,
  experienceTablesById,
  growthCurvesById,
}: {
  source: CombatantSource;
  side: BattleSide;
  partyIndex: BattlePartyIndex;
  foodDefinitionsById: ReadonlyMap<FoodId, BattleFoodDefinitionInput>;
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>;
  modifierDefinitions: readonly ModifierDefinition[];
  experienceTablesById: ReadonlyMap<ExperienceTableDefinition["id"], ExperienceTableDefinition>;
  growthCurvesById: ReadonlyMap<GrowthCurveDefinition["id"], GrowthCurveDefinition>;
}): BattleCombatantState => {
  assertNonBlankString(source.instanceId, "combatant instanceId");

  const foodDefinition = getRequiredValue(foodDefinitionsById, source.foodId, "FoodDefinition");
  const experienceTable = getRequiredValue(
    experienceTablesById,
    foodDefinition.experienceTableId,
    "ExperienceTableDefinition",
  );
  const growthCurve = getRequiredValue(growthCurvesById, foodDefinition.growthCurveId, "GrowthCurveDefinition");
  assertKnownMoveIds(source.knownMoveIds, moveDefinitionsById, source.instanceId);

  const currentStats = getCurrentFoodStats(foodDefinition, source, experienceTable, growthCurve);
  assertValidInteger(currentStats.hp, `maxHp for combatant ${source.instanceId}`, 1);
  assertValidInteger(currentStats.sp, `maxSp for combatant ${source.instanceId}`, 0);
  assertValidInteger(currentStats.attack, `attack for combatant ${source.instanceId}`, 1);
  assertValidInteger(currentStats.defense, `defense for combatant ${source.instanceId}`, 1);

  return {
    instanceId: source.instanceId,
    foodId: source.foodId,
    attributes: copyFoodAttributes(foodDefinition.attributes, foodDefinition.id),
    side,
    partyIndex,
    name: formatFoodInstanceName({
      baseName: foodDefinition.name,
      modifierDefinitions,
      modifierIds: source.modifierIds,
    }),
    spritePath: foodDefinition.spritePath,
    level: getLevelFromExperience(source, experienceTable),
    maxHp: currentStats.hp,
    currentHp: currentStats.hp,
    maxSp: currentStats.sp,
    currentSp: currentStats.sp,
    attack: currentStats.attack,
    defense: currentStats.defense,
    knownMoveIds: [...source.knownMoveIds],
    rest: {
      isResting: false,
      remainingTurns: 0,
    },
    statStages: {
      attack: {
        stage: 0,
        remainingTurns: 0,
      },
      defense: {
        stage: 0,
        remainingTurns: 0,
      },
    },
    guard: {
      isActive: false,
    },
    evasionUp: {
      isActive: false,
      remainingTurns: 0,
    },
    statuses: [],
    moveRuntime: {},
  };
};

export const createBattleState = ({
  battleId,
  battleType,
  firstSide,
  playerParty,
  enemyParty,
  foodDefinitions,
  moveDefinitions,
  modifierDefinitions = sampleModifierDefinitions,
  experienceTables,
  growthCurves,
}: CreateBattleStateInput): BattleState => {
  assertNonBlankString(battleId, "battleId");
  assertBattlePartySize(playerParty.length, "playerParty");
  assertBattlePartySize(enemyParty.length, "enemyParty");

  const playerInstanceIds = playerParty.map((foodInstance) => foodInstance.instanceId);
  const enemyInstanceIds = enemyParty.map((foodInstance) => foodInstance.instanceId);
  const allInstanceIds = [...playerInstanceIds, ...enemyInstanceIds];

  assertNoDuplicateIds(playerInstanceIds, "playerParty");
  assertNoDuplicateIds(enemyInstanceIds, "enemyParty");
  assertNoDuplicateIds(allInstanceIds, "battle parties");

  const foodDefinitionsById = new Map(foodDefinitions.map((foodDefinition) => [foodDefinition.id, foodDefinition]));
  const moveDefinitionsById = new Map(moveDefinitions.map((moveDefinition) => [moveDefinition.id, moveDefinition]));
  const experienceTablesById = new Map(
    experienceTables.map((experienceTable) => [experienceTable.id, experienceTable]),
  );
  const growthCurvesById = new Map(growthCurves.map((growthCurve) => [growthCurve.id, growthCurve]));

  return {
    battleId,
    battleType,
    phase: "intro",
    turnNumber: INITIAL_BATTLE_TURN_NUMBER,
    firstSide,
    currentSide: firstSide,
    playerCombatants: playerParty.map((foodInstance, index) =>
      createCombatantState({
        source: foodInstance,
        side: "player",
        partyIndex: toPartyIndex(index),
        foodDefinitionsById,
        moveDefinitionsById,
        modifierDefinitions,
        experienceTablesById,
        growthCurvesById,
      }),
    ),
    enemyCombatants: enemyParty.map((enemy, index) =>
      createCombatantState({
        source: enemy,
        side: "enemy",
        partyIndex: toPartyIndex(index),
        foodDefinitionsById,
        moveDefinitionsById,
        modifierDefinitions,
        experienceTablesById,
        growthCurvesById,
      }),
    ),
    selectedActions: [],
    logs: [],
    result: {
      status: "ongoing",
    },
  };
};
