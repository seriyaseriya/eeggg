"use client";

import { useState } from "react";
import { StageScene, type StageSakuraRoadReturnState } from "@/features/stage/components/StageScene";
import { SAKURA_STAGE_DEFINITION } from "@/features/sakura-stage/logic/sakuraStageDefinition";
import {
  getSakuraStage2DMapDefinition,
  isSakuraStage2DMapId,
  resolveSakuraStage2DPlayerPosition,
} from "@/features/sakura-stage/logic/sakuraStage2DMapDefinitions";
import type { BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { SavedStageExplorationState } from "@/features/save/types";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import { Stage2DScene } from "@/features/stage-2d/components/Stage2DScene";

export type SakuraStageSceneProps = {
  defeatedBossGateIds?: readonly string[];
  defeatedEnemySymbolIds?: readonly string[];
  ignoredEnemySymbolId?: string;
  initialDialogueId?: string;
  initialMapId?: string;
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onBattleRequest?: (request: BattleRequest) => void;
  onExplorationSnapshotChange?: (snapshot: SavedStageExplorationState) => void;
  onNavigateWorld: (destinationId: WorldDestinationId) => void;
  onReturnToSakuraRoad: (returnState: StageSakuraRoadReturnState) => void;
  onStoryEventComplete?: (eventId: string) => void;
  openedChestIds?: readonly string[];
  sparringVictoryIds?: readonly string[];
  completedStoryFlagIds?: readonly string[];
  completedStoryEventIds?: readonly string[];
  storyObjective?: string;
  storyProgress?: string;
};

export const SakuraStageScene = ({
  defeatedBossGateIds,
  defeatedEnemySymbolIds,
  ignoredEnemySymbolId,
  initialDialogueId,
  initialMapId,
  initialPlayerPosition,
  isInteractionLocked,
  onBattleRequest,
  onExplorationSnapshotChange,
  onNavigateWorld,
  onReturnToSakuraRoad,
  onStoryEventComplete,
  openedChestIds,
  sparringVictoryIds,
  completedStoryFlagIds,
  completedStoryEventIds,
  storyObjective,
  storyProgress,
}: SakuraStageSceneProps) => {
  const [pendingInitialDialogueId, setPendingInitialDialogueId] = useState(initialDialogueId);
  const [activeMapId, setActiveMapId] = useState(initialMapId ?? SAKURA_STAGE_DEFINITION.initialMapId);
  const active2DMapDefinition = getSakuraStage2DMapDefinition(activeMapId);
  const [activeInitialPlayerPosition, setActiveInitialPlayerPosition] = useState(
    isSakuraStage2DMapId(initialMapId ?? SAKURA_STAGE_DEFINITION.initialMapId)
      ? resolveSakuraStage2DPlayerPosition({
          mapId: initialMapId ?? SAKURA_STAGE_DEFINITION.initialMapId,
          position: initialPlayerPosition,
          spawnId: "from-recipe-map",
        })
      : initialPlayerPosition,
  );

  const handleExplorationSnapshotChange = (snapshot: SavedStageExplorationState) => {
    onExplorationSnapshotChange?.(snapshot);
    if (snapshot.currentMapId === activeMapId) return;
    const previousMapId = activeMapId;
    setActiveMapId(snapshot.currentMapId);
    setActiveInitialPlayerPosition(
      isSakuraStage2DMapId(snapshot.currentMapId)
        ? resolveSakuraStage2DPlayerPosition({
            mapId: snapshot.currentMapId,
            spawnId: `from-${previousMapId}`,
          })
        : snapshot.playerPosition,
    );
  };

  const handleStageMapChange = (mapId: string, destinationSpawnId?: string) => {
    setActiveMapId(mapId);
    setActiveInitialPlayerPosition(
      isSakuraStage2DMapId(mapId)
        ? resolveSakuraStage2DPlayerPosition({ mapId, spawnId: destinationSpawnId })
        : undefined,
    );
  };

  if (active2DMapDefinition) {
    return (
      <Stage2DScene
        key={`${activeMapId}:${activeInitialPlayerPosition?.join(",") ?? "spawn"}`}
        completedStoryEventIds={completedStoryEventIds}
        completedStoryFlagIds={completedStoryFlagIds}
        defeatedBossGateIds={defeatedBossGateIds}
        defeatedEnemySymbolIds={defeatedEnemySymbolIds}
        definition={active2DMapDefinition}
        initialDialogueId={pendingInitialDialogueId}
        initialPlayerPosition={activeInitialPlayerPosition}
        isInteractionLocked={isInteractionLocked}
        onBattleRequest={onBattleRequest}
        onExplorationSnapshotChange={onExplorationSnapshotChange}
        onInitialDialogueComplete={() => setPendingInitialDialogueId(undefined)}
        onNavigateWorld={onNavigateWorld}
        onStageMapChange={handleStageMapChange}
        onStoryEventComplete={onStoryEventComplete}
        openedChestIds={openedChestIds}
        sparringVictoryIds={sparringVictoryIds}
        stageDefinition={SAKURA_STAGE_DEFINITION}
        stageId={SAKURA_STAGE_DEFINITION.id}
        storyObjective={storyObjective}
        storyProgress={storyProgress}
      />
    );
  }

  return (
    <StageScene
      completedStoryEventIds={completedStoryEventIds}
      defeatedBossGateIds={defeatedBossGateIds}
      defeatedEnemySymbolIds={defeatedEnemySymbolIds}
      definition={SAKURA_STAGE_DEFINITION}
      ignoredEnemySymbolId={ignoredEnemySymbolId}
      initialMapId={activeMapId}
      initialPlayerPosition={activeInitialPlayerPosition}
      isInteractionLocked={isInteractionLocked}
      onBattleRequest={onBattleRequest}
      onExplorationSnapshotChange={handleExplorationSnapshotChange}
      onNavigateWorld={onNavigateWorld}
      onReturnToSakuraRoad={onReturnToSakuraRoad}
      onStoryEventComplete={onStoryEventComplete}
      openedChestIds={openedChestIds}
      sparringVictoryIds={sparringVictoryIds}
      completedStoryFlagIds={completedStoryFlagIds}
      storyObjective={storyObjective}
      storyProgress={storyProgress}
    />
  );
};
