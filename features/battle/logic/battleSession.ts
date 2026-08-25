import type { BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { BattleContract, BattleEnemyInput, BattleEngine, BattleRewardDefinition, BattleType } from "@/features/battle/types";
import { getEnemyFormalSkillLoadout, type EnemyBattleRole } from "@/features/battle/data/enemyFormalSkillLoadouts";
import { getDungeonEncounterDefinition, resolveDungeonEncounterEnemies, type DungeonEncounterDefinition } from "@/features/dungeon/data/dungeonEncounters";
import { foodCatalog } from "@/features/food/data/foods";
import type { FoodMasterSkeleton } from "@/features/food/types";
import { foodInstanceId } from "@/features/game/types/ids";

export type BattleDefinition = {
  battleContract: BattleContract;
  battleEngine: BattleEngine;
  encounterId: string;
  battleType: "dungeon" | "stage";
  battleStateType: BattleType;
  enemyParty: readonly BattleEnemyInput[];
  firstVictoryRecipeId?: string;
  rewardDefinition: BattleRewardDefinition;
  returnContext:
    | {
        returnScene: "dungeon";
        dungeonId: string;
        mapId: string;
        enemySymbolId: string;
        playerPosition: readonly [number, number, number];
      }
    | {
        battleSource: "enemy-symbol" | "sparring" | "boss-gate";
        returnScene: "stage";
        stageId: string;
        mapId: string;
        enemySymbolId: string;
        bossGateId?: string;
        stageClearDefinitionId?: string;
        playerPosition: readonly [number, number, number];
        defeatedEnemySymbolIds: readonly string[];
        defeatedBossGateIds: readonly string[];
        openedChestIds: readonly string[];
        sparringVictoryIds: readonly string[];
      };
};

export type BattleSessionOptions = {
  encounterDefinitions?: readonly DungeonEncounterDefinition[];
  foodDefinitions?: readonly Pick<FoodMasterSkeleton, "id" | "levelRewards">[];
  randomSource?: () => number;
};

const zeroStats = () => ({ hp: 0, attack: 0, defense: 0, sp: 0 });

const getFoodDefinition = (
  foodIdValue: DungeonEncounterDefinition["enemies"][number]["foodId"],
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "id" | "levelRewards">[],
) => {
  const foodDefinition = foodDefinitions.find((food) => food.id === foodIdValue);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found for dungeon encounter enemy: ${String(foodIdValue)}.`);
  return foodDefinition;
};

const getFirstMoveId = (foodDefinition: Pick<FoodMasterSkeleton, "id" | "levelRewards">) => {
  const moveReward = foodDefinition.levelRewards.find((reward) => reward.kind === "move");
  if (!moveReward) throw new RangeError(`FoodDefinition has no level 1 move for dungeon encounter enemy: ${String(foodDefinition.id)}.`);
  return moveReward.moveId;
};

const createEncounterEnemyParty = ({
  battleId,
  enemySymbolId,
  enemies,
  foodDefinitions,
  battleRole,
}: {
  battleId: string;
  battleRole: EnemyBattleRole;
  enemies: readonly DungeonEncounterDefinition["enemies"][number][];
  enemySymbolId: string;
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "id" | "levelRewards">[];
}): BattleEnemyInput[] =>
  enemies.map((enemy, index) => {
    const foodDefinition = getFoodDefinition(enemy.foodId, foodDefinitions);
    return {
      instanceId: foodInstanceId(`${enemySymbolId}_enemy_${index + 1}`),
      foodId: enemy.foodId,
      experience: enemy.experience,
      inheritedStatBonuses: enemy.inheritedStatBonuses ?? zeroStats(),
      battleScaling: enemy.battleScaling,
      knownMoveIds: [getFirstMoveId(foodDefinition)],
      equippedSkillIds: enemy.equippedSkillIds ?? getEnemyFormalSkillLoadout({
        battleId,
        battleRole,
        foodId: enemy.foodId,
      }),
    };
  });

const createRewardDefinition = (
  encounter: DungeonEncounterDefinition,
  enemies: readonly DungeonEncounterDefinition["enemies"][number][],
): BattleRewardDefinition => {
  if (enemies.every((enemy) => enemy.rewardExperience !== undefined && enemy.rewardFe !== undefined)) {
    return {
      partyExperience: enemies.reduce((total, enemy) => total + (enemy.rewardExperience ?? 0), 0),
      earnedFe: enemies.reduce((total, enemy) => total + (enemy.rewardFe ?? 0), 0),
    };
  }
  return encounter.rewardDefinition;
};

const resolveBattleEngine = (request: BattleRequest): BattleEngine => {
  if (request.battleEngine) return request.battleEngine;
  if (request.returnScene === "dungeon") return "realtime";
  if (request.battleSource === "enemy-symbol" || request.battleSource === "sparring" || request.battleSource === "boss-gate") return "realtime";
  return "legacy";
};

const resolveEnemyBattleRole = (
  request: BattleRequest,
  encounter: DungeonEncounterDefinition,
): EnemyBattleRole => {
  if (encounter.battleStateType === "boss") return "boss";
  if (request.returnScene === "stage" && request.battleSource === "sparring") return "npc";
  return "normal";
};

const createBattleContract = (
  request: BattleRequest,
  encounter: DungeonEncounterDefinition,
): BattleContract => {
  if (request.returnScene === "dungeon") {
    return {
      kind: encounter.firstVictoryRecipeId ? "dungeon-first-victory-recipe" : "normal-encounter",
      normalReward: "victory-only",
      specialReward: encounter.firstVictoryRecipeId ? "first-victory-recipe" : "none",
      victoryProgression: "mark-enemy-defeated",
      defeatProgression: "none",
      surrenderProgression: "none",
      returnPolicy: "dungeon",
    };
  }

  if (request.battleSource === "boss-gate") {
    return {
      kind: "stage-boss-gate",
      normalReward: "victory-only",
      specialReward: request.stageClearDefinitionId ? "stage-completion" : "story-victory",
      victoryProgression: "mark-boss-gate-defeated",
      defeatProgression: "none",
      surrenderProgression: "none",
      returnPolicy: "stage",
    };
  }

  if (request.battleSource === "sparring") {
    return {
      kind: "stage-sparring",
      normalReward: "victory-only",
      specialReward: "story-victory",
      victoryProgression: "mark-sparring-victory",
      defeatProgression: "story-result",
      surrenderProgression: "story-result",
      returnPolicy: "stage",
    };
  }

  return {
    kind: "stage-enemy-symbol",
    normalReward: "victory-only",
    specialReward: "none",
    victoryProgression: "mark-enemy-defeated",
    defeatProgression: "none",
    surrenderProgression: "none",
    returnPolicy: "stage",
  };
};

export const createBattleSession = (
  request: BattleRequest,
  {
    encounterDefinitions,
    foodDefinitions = foodCatalog,
    randomSource = () => Math.random(),
  }: BattleSessionOptions = {},
): BattleDefinition => {
  const encounter = getDungeonEncounterDefinition(request.encounterId, encounterDefinitions);
  const encounterRandomRolls =
    request.returnScene === "dungeon" ? request.encounterRandomRolls ?? [randomSource(), randomSource()] : [randomSource(), randomSource()];
  const enemies = resolveDungeonEncounterEnemies(encounter, encounterRandomRolls);

  return {
    battleContract: createBattleContract(request, encounter),
    battleEngine: resolveBattleEngine(request),
    encounterId: request.encounterId,
    battleType: request.returnScene,
    battleStateType: encounter.battleStateType,
    enemyParty: createEncounterEnemyParty({
      battleId: encounter.id,
      battleRole: resolveEnemyBattleRole(request, encounter),
      enemies,
      enemySymbolId: request.enemySymbolId,
      foodDefinitions,
    }),
    firstVictoryRecipeId: encounter.firstVictoryRecipeId,
    rewardDefinition: createRewardDefinition(encounter, enemies),
    returnContext:
      request.returnScene === "dungeon"
        ? {
            returnScene: request.returnScene,
            dungeonId: request.dungeonId,
            mapId: request.mapId,
            enemySymbolId: request.enemySymbolId,
            playerPosition: request.playerPosition,
          }
        : {
            battleSource: request.battleSource,
            returnScene: request.returnScene,
            stageId: request.stageId,
            mapId: request.mapId,
            enemySymbolId: request.enemySymbolId,
            bossGateId: request.bossGateId,
            stageClearDefinitionId: request.stageClearDefinitionId,
            playerPosition: request.playerPosition,
            defeatedEnemySymbolIds: request.defeatedEnemySymbolIds,
            defeatedBossGateIds: request.defeatedBossGateIds,
            openedChestIds: request.openedChestIds,
            sparringVictoryIds: request.sparringVictoryIds,
          },
  };
};
