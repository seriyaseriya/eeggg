import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import type { WorldCollider, WorldInteractionTarget, WorldMovementBounds } from "@/features/world/logic/worldMovement";
import type { WorldFollowCameraHorizontalClamp } from "@/features/world/components/WorldFollowCamera";
import type { FoodId, RecipeId } from "@/features/game/types/ids";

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
    }
  | {
      type: "warp";
      mapId: string;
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
  displayName?: string;
  chaseStartDistance?: number;
  chaseStopDistance?: number;
  chaseDurationSeconds?: number;
  chaseSpeed?: number;
  returnSpeed?: number;
  texturePath?: string;
  width?: number;
  height?: number;
};

export type DungeonIllustrationDefinition = {
  id: string;
  position: readonly [number, number, number];
  rotationY?: number;
  width: number;
  height: number;
  renderOrder?: number;
  texturePath: string;
};

export type DungeonNpcDefinition = WorldInteractionTarget & {
  id: string;
  foodId: FoodId;
  displayName: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  dialogueId: string;
  battleEncounterId?: string;
  battleConfirmMessage?: string;
  declineDestination?: { type: "warp"; mapId: string };
  width?: number;
  height?: number;
};

export type DungeonChestDefinition = WorldInteractionTarget & {
  id: string;
  label: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  rewardRecipeId: RecipeId;
  unopenedMessage: string;
  openedMessage: string;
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
    texturePath?: string;
    textureRepeat?: readonly [number, number];
  };
  roads: readonly DungeonRoadDefinition[];
  colliders: readonly WorldCollider[];
  movementBounds?: WorldMovementBounds;
  exits: readonly DungeonExitDefinition[];
  enemySymbols: readonly DungeonEnemySymbolDefinition[];
  illustrations: readonly DungeonIllustrationDefinition[];
  npcs: readonly DungeonNpcDefinition[];
  chests: readonly DungeonChestDefinition[];
  camera: {
    position: readonly [number, number, number];
    fov: number;
    near: number;
    far: number;
    fixedLookAtZ?: number;
    fixedZ?: number;
    followZStrength?: number;
    followHeight: number;
    horizontalClamp?: WorldFollowCameraHorizontalClamp;
    lookAtHeight?: number;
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
  dialogues?: readonly {
    id: string;
    speakerName: string;
    lines: readonly string[];
  }[];
};
