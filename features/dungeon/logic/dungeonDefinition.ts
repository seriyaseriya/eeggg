import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import type { WorldCollider, WorldInteractionTarget } from "@/features/world/logic/worldMovement";

export type DungeonExitDestination =
  | {
      type: "world";
      destinationId: WorldDestinationId;
    }
  | {
      type: "dungeon-map";
      mapId: string;
    }
  | {
      type: "message";
      message: string;
    };

export type DungeonExitDefinition = WorldInteractionTarget & {
  id: string;
  label: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  destination: DungeonExitDestination;
  confirmMessage: string;
};

export type DungeonRoadDefinition = {
  id: string;
  position: readonly [number, number, number];
  width: number;
  length: number;
  color: string;
  roughness?: number;
};

export type DungeonEnemySymbolDefinition = {
  id: string;
  position: readonly [number, number, number];
  radius: number;
  encounterId: string;
  texturePath?: string;
  width?: number;
  height?: number;
};

export type DungeonMapDefinition = {
  id: string;
  displayName: string;
  playerSpawn: readonly [number, number, number];
  playerRadius: number;
  outerRadius: number;
  ground: {
    size: readonly [number, number];
    color: string;
    roughness?: number;
  };
  roads: readonly DungeonRoadDefinition[];
  colliders: readonly WorldCollider[];
  exits: readonly DungeonExitDefinition[];
  enemySymbols: readonly DungeonEnemySymbolDefinition[];
  camera: {
    position: readonly [number, number, number];
    fov: number;
    near: number;
    far: number;
    followHeight: number;
    trailingZ: number;
  };
  sky: {
    color: string;
    fogNear: number;
    fogFar: number;
  };
  lighting: {
    ambientIntensity: number;
    directionalPosition: readonly [number, number, number];
    directionalIntensity: number;
  };
};

export type DungeonDefinition = {
  id: string;
  displayName: string;
  initialMapId: string;
  maps: readonly DungeonMapDefinition[];
};
