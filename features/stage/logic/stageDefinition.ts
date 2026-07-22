import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import type { WorldCollider, WorldInteractionTarget } from "@/features/world/logic/worldMovement";
import type { FoodId } from "@/features/game/types/ids";

export type StageExitDestination =
  | {
      type: "world";
      destinationId: WorldDestinationId;
    }
  | {
      type: "stage-map";
      mapId: string;
    }
  | {
      type: "sakura-road";
      mapId: string;
      playerPosition: readonly [number, number, number];
    };

export type StageExitDefinition = WorldInteractionTarget & {
  id: string;
  label: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  destination: StageExitDestination;
  confirmMessage: string;
};

export type StageRoadDefinition = {
  id: string;
  position: readonly [number, number, number];
  width: number;
  length: number;
  color: string;
  roughness?: number;
};

export type StageIllustrationDefinition = {
  id: string;
  position: readonly [number, number, number];
  rotationY?: number;
  width: number;
  height: number;
  color?: string;
  opacity?: number;
  renderOrder?: number;
  texturePath?: string;
  animation?: {
    type: "sway";
    amplitude: number;
    speed: number;
    axis: "x" | "z";
  };
};

export type StageDialogueDefinition = {
  id: string;
  speakerName: string;
  lines: readonly string[];
};

export type StageNpcDefinition = WorldInteractionTarget & {
  id: string;
  foodId: FoodId;
  displayName: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  dialogueId: string;
  battleEncounterId?: string;
  postVictoryDialogueId?: string;
  color?: string;
};

export type StageInspectPointDefinition = WorldInteractionTarget & {
  id: string;
  label: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  dialogueId: string;
  dialogueIds?: readonly string[];
  battleEncounterId?: string;
  postVictoryDialogueId?: string;
  stageClearDefinitionId?: string;
};

export type StageEnemyDefinition = {
  id: string;
  foodId: FoodId;
  displayName: string;
  position: readonly [number, number, number];
  markerPosition: readonly [number, number, number];
  radius: number;
  encounterId: string;
  movement?:
    | {
        type: "stationary";
      }
    | {
        type: "patrol";
        points: readonly (readonly [number, number, number])[];
        speed: number;
      };
  color?: string;
};

export type StageChestDefinition = WorldInteractionTarget & {
  id: string;
  label: string;
  position: { x: number; z: number };
  markerPosition: readonly [number, number, number];
  interactionRadius: number;
  dialogueId: string;
  openedDialogueId: string;
};

export type StageMapDefinition = {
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
  roads: readonly StageRoadDefinition[];
  colliders: readonly WorldCollider[];
  exits: readonly StageExitDefinition[];
  illustrations: readonly StageIllustrationDefinition[];
  npcs: readonly StageNpcDefinition[];
  inspectPoints: readonly StageInspectPointDefinition[];
  enemies: readonly StageEnemyDefinition[];
  chests: readonly StageChestDefinition[];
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

export type StageDefinition = {
  id: string;
  displayName: string;
  initialMapId: string;
  maps: readonly StageMapDefinition[];
  dialogues: readonly StageDialogueDefinition[];
};
