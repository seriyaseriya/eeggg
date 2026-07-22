"use client";

import { StageScene, type StageSakuraRoadReturnState } from "@/features/stage/components/StageScene";
import { SAKURA_STAGE_DEFINITION } from "@/features/sakura-stage/logic/sakuraStageDefinition";
import type { BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { SavedStageExplorationState } from "@/features/save/types";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";

export type SakuraStageSceneProps = {
  defeatedBossGateIds?: readonly string[];
  defeatedEnemySymbolIds?: readonly string[];
  ignoredEnemySymbolId?: string;
  initialMapId?: string;
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onBattleRequest?: (request: BattleRequest) => void;
  onExplorationSnapshotChange?: (snapshot: SavedStageExplorationState) => void;
  onNavigateWorld: (destinationId: WorldDestinationId) => void;
  onReturnToSakuraRoad: (returnState: StageSakuraRoadReturnState) => void;
  openedChestIds?: readonly string[];
  sparringVictoryIds?: readonly string[];
};

export const SakuraStageScene = ({
  defeatedBossGateIds,
  defeatedEnemySymbolIds,
  ignoredEnemySymbolId,
  initialMapId,
  initialPlayerPosition,
  isInteractionLocked,
  onBattleRequest,
  onExplorationSnapshotChange,
  onNavigateWorld,
  onReturnToSakuraRoad,
  openedChestIds,
  sparringVictoryIds,
}: SakuraStageSceneProps) => (
  <StageScene
    defeatedBossGateIds={defeatedBossGateIds}
    defeatedEnemySymbolIds={defeatedEnemySymbolIds}
    definition={SAKURA_STAGE_DEFINITION}
    ignoredEnemySymbolId={ignoredEnemySymbolId}
    initialMapId={initialMapId}
    initialPlayerPosition={initialPlayerPosition}
    isInteractionLocked={isInteractionLocked}
    onBattleRequest={onBattleRequest}
    onExplorationSnapshotChange={onExplorationSnapshotChange}
    onNavigateWorld={onNavigateWorld}
    onReturnToSakuraRoad={onReturnToSakuraRoad}
    openedChestIds={openedChestIds}
    sparringVictoryIds={sparringVictoryIds}
  />
);
