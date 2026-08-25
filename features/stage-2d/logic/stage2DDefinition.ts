import type { FoodId } from "@/features/game/types/ids";
import type { DialogueCharacterId, DialogueReaction } from "@/features/dialogue/logic/dialogueTypes";

export type Stage2DPoint = {
  x: number;
  y: number;
};

export type Stage2DFacing = "left" | "right";

export type Stage2DBackgroundDefinition = {
  src: string;
  width: number;
  height: number;
};

export type Stage2DForegroundDefinition = {
  src: string;
  width: number;
  height: number;
};

export type Stage2DPrototypeWalkMaskDefinition = {
  type: "prototype";
  width: number;
  height: number;
  walkableRects: readonly {
    x: number;
    y: number;
    width: number;
    height: number;
  }[];
};

export type Stage2DImageWalkMaskDefinition = {
  type: "image";
  src: string;
  width: number;
  height: number;
};

export type Stage2DWalkMaskDefinition = Stage2DPrototypeWalkMaskDefinition | Stage2DImageWalkMaskDefinition;

export type Stage2DSpawnPointDefinition = {
  id: string;
  position: Stage2DPoint;
  facing: Stage2DFacing;
};

export type Stage2DNpcDefinition = {
  id: string;
  foodId: FoodId;
  position: Stage2DPoint;
  displayName?: string;
  displayScale?: number;
  dialogueId?: string;
  interactionRadius?: number;
  battleEncounterId?: string;
  battleRequiredProgress?: string;
  preBattleDialogueId?: string;
  postVictoryDialogueId?: string;
  postStoryDialogueId?: string;
  postStoryRequiredFlagId?: string;
  storyEventIds?: readonly string[];
  storyVictoryFlagId?: string;
  hiddenWhenStoryFlagId?: string;
};

export type Stage2DRect = Stage2DPoint & {
  width: number;
  height: number;
};

export type Stage2DPlayerPerspectiveDefinition = {
  enabled: boolean;
  farY: number;
  nearY: number;
  farScale: number;
  nearScale: number;
};

export type Stage2DExitDefinition = {
  id: string;
  label?: string;
  bounds: Stage2DRect;
  destinationMapId: string;
  destinationSpawnId: string;
  confirmBeforeMove?: boolean;
  confirmMessage?: string;
  requiredStoryFlagId?: string;
  lockedDialogueId?: string;
};

export type Stage2DEventPointDefinition = {
  id: string;
  label?: string;
  eventId: string;
  activation: "auto" | "interact";
  bounds: Stage2DRect;
};

export type Stage2DEnemyDefinition = {
  id: string;
  foodId: FoodId;
  displayName?: string;
  encounterId: string;
  spawnPosition: Stage2DPoint;
  detectRadius: number;
  chaseRadius: number;
  contactRadius: number;
  moveSpeedPixelsPerSecond: number;
};

export type Stage2DSafeAreaDefinition = {
  id: string;
  label?: string;
  bounds: Stage2DRect;
};

export type Stage2DMapDefinition = {
  mapId: string;
  background: Stage2DBackgroundDefinition;
  walkMask: Stage2DWalkMaskDefinition;
  foreground?: Stage2DForegroundDefinition | null;
  dialogueOverrides?: Record<string, Stage2DDialogueOverrideDefinition>;
  playerSpawn: Stage2DPoint & {
    facing: Stage2DFacing;
  };
  playerScale?: number;
  playerPerspective?: Stage2DPlayerPerspectiveDefinition;
  playerMoveSpeedMultiplier?: number;
  verticalSpeedMultiplier?: number;
  playerRadius: number;
  playerSpeedPixelsPerSecond: number;
  spawnPoints?: readonly Stage2DSpawnPointDefinition[];
  npcs?: readonly Stage2DNpcDefinition[];
  exits?: readonly Stage2DExitDefinition[];
  eventPoints?: readonly Stage2DEventPointDefinition[];
  enemies?: readonly Stage2DEnemyDefinition[];
  safeAreas?: readonly Stage2DSafeAreaDefinition[];
};

export type Stage2DDialogueOverrideDefinition = {
  speakerName: string;
  lines: readonly (string | Stage2DDialogueOverrideLineDefinition)[];
};

export type Stage2DDialogueOverrideLineDefinition = {
  speakerId?: DialogueCharacterId;
  speakerName?: string;
  text: string;
  voiceId?: string;
  reaction?: DialogueReaction;
};
