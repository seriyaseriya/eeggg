"use client";

import { DungeonScene } from "@/features/dungeon/components/DungeonScene";
import { SAKURA_ROAD_DEFINITION } from "@/features/sakura-road/logic/sakuraRoadDefinition";
import type { BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";

export const SakuraRoadScene = ({
  initialIgnoredEnemySymbolId,
  initialMapId,
  initialPlayerPosition,
  isInteractionLocked = false,
  onBattleRequest,
  onLocationChange,
  onNavigate,
}: {
  initialIgnoredEnemySymbolId?: string;
  initialMapId?: string;
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onBattleRequest: (request: BattleRequest) => void;
  onLocationChange?: (mapId: string, playerPosition: readonly [number, number, number]) => void;
  onNavigate: (destinationId: WorldDestinationId) => void;
}) => (
  <DungeonScene
    definition={SAKURA_ROAD_DEFINITION}
    initialIgnoredEnemySymbolId={initialIgnoredEnemySymbolId}
    initialMapId={initialMapId}
    initialPlayerPosition={initialPlayerPosition}
    isInteractionLocked={isInteractionLocked}
    onBattleRequest={onBattleRequest}
    onLocationChange={onLocationChange}
    onNavigate={onNavigate}
  />
);
