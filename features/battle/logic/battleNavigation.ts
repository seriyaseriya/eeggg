import type { BattleEngine } from "@/features/battle/types";

export type BattleRequest =
  | {
      battleEngine?: BattleEngine;
      encounterId: string;
      returnScene: "dungeon";
      dungeonId: string;
      mapId: string;
      enemySymbolId: string;
      encounterRandomRolls?: readonly number[];
      playerPosition: readonly [number, number, number];
    }
  | {
      battleEngine?: BattleEngine;
      battleSource: "enemy-symbol" | "sparring" | "boss-gate";
      encounterId: string;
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

export const createDungeonBattleRequest = ({
  dungeonId,
  encounterId,
  enemySymbolId,
  mapId,
  playerPosition,
  encounterRandomRolls,
  battleEngine,
}: {
  battleEngine?: BattleEngine;
  dungeonId: string;
  encounterId: string;
  enemySymbolId: string;
  mapId: string;
  encounterRandomRolls?: readonly number[];
  playerPosition: readonly [number, number, number];
}): BattleRequest => ({
  battleEngine,
  encounterId,
  encounterRandomRolls,
  returnScene: "dungeon",
  dungeonId,
  mapId,
  enemySymbolId,
  playerPosition,
});

export const createStageBattleRequest = ({
  battleSource,
  bossGateId,
  defeatedBossGateIds,
  defeatedEnemySymbolIds,
  encounterId,
  enemySymbolId,
  mapId,
  openedChestIds,
  playerPosition,
  sparringVictoryIds,
  stageClearDefinitionId,
  stageId,
  battleEngine,
}: {
  battleEngine?: BattleEngine;
  battleSource: "enemy-symbol" | "sparring" | "boss-gate";
  bossGateId?: string;
  defeatedBossGateIds: readonly string[];
  defeatedEnemySymbolIds: readonly string[];
  encounterId: string;
  enemySymbolId: string;
  mapId: string;
  openedChestIds: readonly string[];
  playerPosition: readonly [number, number, number];
  sparringVictoryIds: readonly string[];
  stageClearDefinitionId?: string;
  stageId: string;
}): BattleRequest => ({
  battleSource,
  battleEngine,
  bossGateId,
  defeatedBossGateIds,
  defeatedEnemySymbolIds,
  encounterId,
  enemySymbolId,
  mapId,
  openedChestIds,
  playerPosition,
  returnScene: "stage",
  sparringVictoryIds,
  stageClearDefinitionId,
  stageId,
});
