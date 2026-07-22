import type { BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { BattleEnemyInput, BattleRewardDefinition, BattleType } from "@/features/battle/types";
import { getDungeonEncounterDefinition, type DungeonEncounterDefinition } from "@/features/dungeon/data/dungeonEncounters";
import { foodCatalog } from "@/features/food/data/foods";
import type { FoodMasterSkeleton } from "@/features/food/types";
import { foodInstanceId } from "@/features/game/types/ids";

export type BattleDefinition = {
  encounterId: string;
  battleType: "dungeon" | "stage";
  battleStateType: BattleType;
  enemyParty: readonly BattleEnemyInput[];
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
  encounter,
  enemySymbolId,
  foodDefinitions,
}: {
  encounter: DungeonEncounterDefinition;
  enemySymbolId: string;
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "id" | "levelRewards">[];
}): BattleEnemyInput[] =>
  encounter.enemies.map((enemy, index) => {
    const foodDefinition = getFoodDefinition(enemy.foodId, foodDefinitions);
    return {
      instanceId: foodInstanceId(`${enemySymbolId}_enemy_${index + 1}`),
      foodId: enemy.foodId,
      experience: enemy.experience,
      inheritedStatBonuses: zeroStats(),
      knownMoveIds: [getFirstMoveId(foodDefinition)],
    };
  });

export const createBattleSession = (
  request: BattleRequest,
  {
    encounterDefinitions,
    foodDefinitions = foodCatalog,
  }: BattleSessionOptions = {},
): BattleDefinition => {
  const encounter = getDungeonEncounterDefinition(request.encounterId, encounterDefinitions);

  return {
    encounterId: request.encounterId,
    battleType: request.returnScene,
    battleStateType: encounter.battleStateType,
    enemyParty: createEncounterEnemyParty({
      encounter,
      enemySymbolId: request.enemySymbolId,
      foodDefinitions,
    }),
    rewardDefinition: encounter.rewardDefinition,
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
