export type BattleRequest =
  | {
      encounterId: string;
      returnScene: "dungeon";
      dungeonId: string;
      mapId: string;
      enemySymbolId: string;
      playerPosition: readonly [number, number, number];
    }
  | {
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
}: {
  dungeonId: string;
  encounterId: string;
  enemySymbolId: string;
  mapId: string;
  playerPosition: readonly [number, number, number];
}): BattleRequest => ({
  encounterId,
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
}: {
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
