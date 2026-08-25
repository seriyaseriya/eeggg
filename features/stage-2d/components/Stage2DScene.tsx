"use client";

import type { CSSProperties, ReactNode } from "react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createStageBattleRequest, type BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { SavedStageExplorationState } from "@/features/save/types";
import type {
  StageDefinition,
  StageInspectPointDefinition,
  StageStoryEventChoiceDefinition,
  StageStoryEventDefinition,
} from "@/features/stage/logic/stageDefinition";
import { Stage2DPlayer } from "@/features/stage-2d/components/Stage2DPlayer";
import type {
  Stage2DEventPointDefinition,
  Stage2DEnemyDefinition,
  Stage2DExitDefinition,
  Stage2DFacing,
  Stage2DMapDefinition,
  Stage2DNpcDefinition,
  Stage2DPoint,
  Stage2DRect,
} from "@/features/stage-2d/logic/stage2DDefinition";
import {
  createInitialStage2DEnemyStates,
  isStage2DPointInsideSafeArea,
  updateStage2DEnemyState,
  type Stage2DEnemyState,
} from "@/features/stage-2d/logic/stage2DEnemyMovement";
import { getStage2DEntityZIndex } from "@/features/stage-2d/logic/stage2DRendering";
import { createStage2DWalkMask, type Stage2DWalkMask } from "@/features/stage-2d/logic/walkMask";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import { voiceMasterVolume } from "@/features/audio/data/voiceSettings";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext } from "@/features/audio/logic/audioElementGain";
import { resolveDialogueVoiceSrc } from "@/features/audio/logic/dialogueVoiceResolver";
import { DIALOGUE_PORTRAIT_DEFINITIONS, getDialoguePortraitDefinition } from "@/features/dialogue/data/dialoguePortraitDefinitions";
import type { DialogueCharacterId, DialogueReaction } from "@/features/dialogue/logic/dialogueTypes";

type Stage2DInteraction =
  | { kind: "npc"; id: string; npc: Stage2DNpcDefinition; distance: number }
  | { kind: "exit"; id: string; exit: Stage2DExitDefinition; distance: number }
  | { kind: "eventPoint"; id: string; eventPoint: Stage2DEventPointDefinition; distance: number };

type Stage2DSceneProps = {
  completedStoryEventIds?: readonly string[];
  completedStoryFlagIds?: readonly string[];
  defeatedBossGateIds?: readonly string[];
  defeatedEnemySymbolIds?: readonly string[];
  definition: Stage2DMapDefinition;
  initialDialogueId?: string;
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onBattleRequest?: (request: BattleRequest) => void;
  onExplorationSnapshotChange?: (snapshot: SavedStageExplorationState) => void;
  onInitialDialogueComplete?: () => void;
  onNavigateWorld: (destinationId: WorldDestinationId) => void;
  onStageMapChange: (mapId: string, destinationSpawnId?: string) => void;
  onStoryEventComplete?: (eventId: string) => void;
  openedChestIds?: readonly string[];
  sparringVictoryIds?: readonly string[];
  stageDefinition: StageDefinition;
  stageId: string;
  storyObjective?: string;
  storyProgress?: string;
};

type ResolvedStage2DDialogueLine = {
  speakerId: string;
  speakerName: string;
  speakerNpcId?: string;
  portraitSrc: string;
  text: string;
  voiceId?: string;
  reaction?: DialogueReaction;
};

type ResolvedStage2DDialogueDefinition = {
  id: string;
  speakerName: string;
  lines: readonly ResolvedStage2DDialogueLine[];
};

const getDialoguePageKey = (
  dialogueId: string,
  line: ResolvedStage2DDialogueLine | null | undefined,
  pageIndex: number,
) => `${dialogueId}:${pageIndex}:${line?.speakerId ?? ""}:${line?.text ?? ""}`;

const areStage2DEnemyStatesEqual = (
  previous: readonly Stage2DEnemyState[],
  next: readonly Stage2DEnemyState[],
) => {
  if (previous.length !== next.length) return false;
  return previous.every((state, index) => {
    const candidate = next[index];
    return candidate !== undefined &&
      state.id === candidate.id &&
      state.mode === candidate.mode &&
      state.position.x === candidate.position.x &&
      state.position.y === candidate.position.y;
  });
};

type Stage2DCameraDebugWindow = Window & {
  __stage2dCameraDebug?: {
    cameraTransformWrites: number;
    droppedFrames: number;
    frameCount: number;
    lastCameraX: number;
    lastCameraY: number;
    lastDeltaMs: number;
    lastFrameDurationMs: number;
    lastPlayerScreenX: number;
    lastPlayerScreenY: number;
    lastPlayerWorldX: number;
    lastPlayerWorldY: number;
    lastTargetCameraX: number;
    lastTargetCameraY: number;
    movingCameraFrames: number;
  };
  __stage2dCameraFixed?: boolean;
  __stage2dCameraSmoothingDisabled?: boolean;
};

type Stage2DVisualUpdateMetrics = {
  cameraTransformChanged: boolean;
  cameraX: number;
  cameraY: number;
  playerScreenX: number;
  playerScreenY: number;
  targetCameraX: number;
  targetCameraY: number;
};

const movementKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);

const compactDialoguePanelClass =
  "absolute bottom-4 left-1/2 w-[min(30rem,calc(100%-2rem))] -translate-x-1/2 rounded-[16px] border-[3px] border-[#6b4424] bg-[#fff4d4]/96 p-3 text-[#3b2414] shadow-[0_4px_0_#6b4424]";
const compactDialogueEyebrowClass = "text-[10px] font-black tracking-[0.14em] text-[#90602d]";
const compactDialogueTitleClass = "mt-0.5 text-lg font-black leading-6";
const compactDialogueBodyClass =
  "mt-2 rounded-[12px] border-2 border-[#d0a263] bg-[#fff9e6] p-3 text-xs font-black leading-5";
const compactDialogueButtonClass =
  "min-h-9 rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 text-xs font-black shadow-[0_3px_0_#623716]";
const compactDialogueConfirmButtonClass =
  "min-h-9 rounded-full border-2 border-[#31582f] bg-[#4f8d55] px-4 text-xs font-black text-[#fff4d4] shadow-[0_3px_0_#31582f]";
const dialogueReactionLabels = {
  exclamation: "!",
  question: "?",
  surprise: "!?",
} as const satisfies Record<DialogueReaction, string>;

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const CAMERA_FIXED_AXIS_EPSILON = 1;
const CAMERA_SMOOTHING_PER_SECOND = 24;
const CAMERA_SNAP_EPSILON = 0.01;

const getStage2DDebugWindow = (): Stage2DCameraDebugWindow | null => {
  if (typeof window === "undefined" || process.env.NODE_ENV === "production") return null;
  return window as Stage2DCameraDebugWindow;
};

const normalizeMovement = (movement: Stage2DPoint): Stage2DPoint => {
  const length = Math.hypot(movement.x, movement.y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: movement.x / length, y: movement.y / length };
};

const applyVerticalMovementWeight = (movement: Stage2DPoint, verticalSpeedMultiplier: number): Stage2DPoint =>
  normalizeMovement({ x: movement.x, y: movement.y * verticalSpeedMultiplier });

const getMovementFromKeys = (keys: ReadonlySet<string>): Stage2DPoint => ({
  x: (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0),
  y: (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0),
});

const resolveFacing = (movement: Stage2DPoint, currentFacing: Stage2DFacing): Stage2DFacing => {
  if (movement.x > 0) return "right";
  if (movement.x < 0) return "left";
  return currentFacing;
};

const isPointInsideRect = (point: Stage2DPoint, rect: Stage2DRect) =>
  point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;

const resolvePlayerPerspectiveScale = (definition: Stage2DMapDefinition, y: number) => {
  const perspective = definition.playerPerspective ?? {
    enabled: true,
    farY: 0,
    nearY: definition.background.height,
    farScale: 0.65,
    nearScale: 1,
  };
  if (!perspective.enabled) return 1;
  const normalizedY = clamp((y - perspective.farY) / (perspective.nearY - perspective.farY), 0, 1);
  return perspective.farScale + (perspective.nearScale - perspective.farScale) * normalizedY;
};

const resolveStage2DCameraTargetAxis = ({
  mapSize,
  playerPosition,
  viewportSize,
}: {
  mapSize: number;
  playerPosition: number;
  viewportSize: number;
}) => {
  const maxCamera = mapSize - viewportSize;
  if (maxCamera <= CAMERA_FIXED_AXIS_EPSILON) return { isFixed: true, position: maxCamera / 2 };
  return { isFixed: false, position: clamp(playerPosition - viewportSize / 2, 0, maxCamera) };
};

const resolveStage2DCameraAxis = ({
  mapSize,
  playerPosition,
  viewportSize,
}: {
  mapSize: number;
  playerPosition: number;
  viewportSize: number;
}) =>
  resolveStage2DCameraTargetAxis({
    mapSize,
    playerPosition,
    viewportSize,
  }).position;

const smoothStage2DCameraAxis = ({
  current,
  deltaSeconds,
  isFixed,
  target,
}: {
  current: number;
  deltaSeconds: number;
  isFixed: boolean;
  target: number;
}) => {
  if (isFixed || deltaSeconds <= 0) return target;
  const blend = 1 - Math.exp(-CAMERA_SMOOTHING_PER_SECOND * deltaSeconds);
  const next = current + (target - current) * blend;
  return Math.abs(target - next) <= CAMERA_SNAP_EPSILON ? target : next;
};

const getRectCenter = (rect: Stage2DRect): Stage2DPoint => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
});

const getStage2DInteractionAnchor = (interaction: Stage2DInteraction | null): Stage2DPoint | null => {
  if (!interaction || interaction.kind === "exit") return null;
  if (interaction.kind === "npc") {
    const displayScale = interaction.npc.displayScale ?? 1;
    return {
      x: interaction.npc.position.x,
      y: interaction.npc.position.y - 116 * displayScale - 18,
    };
  }
  return {
    x: interaction.eventPoint.bounds.x + interaction.eventPoint.bounds.width / 2,
    y: interaction.eventPoint.bounds.y - 14,
  };
};

const getStage2DDialogueReactionAnchor = ({
  line,
  npcs,
  playerPosition,
}: {
  line: ResolvedStage2DDialogueLine | null;
  npcs: readonly Stage2DNpcDefinition[];
  playerPosition: Stage2DPoint;
}): Stage2DPoint | null => {
  if (!line?.reaction) return null;
  if (line.speakerId === "hero-tamagou") {
    return {
      x: playerPosition.x,
      y: playerPosition.y - 122,
    };
  }
  const npc = line.speakerNpcId ? npcs.find((candidate) => candidate.id === line.speakerNpcId) ?? null : null;
  if (!npc) return null;
  const displayScale = npc.displayScale ?? 1;
  return {
    x: npc.position.x,
    y: npc.position.y - 128 * displayScale - 20,
  };
};

const resolveNextPosition = ({
  current,
  next,
  playerRadius,
  walkMask,
}: {
  current: Stage2DPoint;
  next: Stage2DPoint;
  playerRadius: number;
  walkMask: Stage2DWalkMask | null;
}): Stage2DPoint => {
  if (!walkMask) return current;

  const clampedNext = {
    x: clamp(next.x, playerRadius, walkMask.width - playerRadius),
    y: clamp(next.y, playerRadius, walkMask.height - playerRadius),
  };
  const candidates = [
    clampedNext,
    { x: clampedNext.x, y: current.y },
    { x: current.x, y: clampedNext.y },
    current,
  ];

  return candidates.find((candidate) => walkMask.isWalkableAt(candidate.x, candidate.y, playerRadius)) ?? current;
};

const toInitial2DPosition = (
  definition: Stage2DMapDefinition,
  initialPlayerPosition: readonly [number, number, number] | undefined,
): Stage2DPoint => {
  const fallback = { x: definition.playerSpawn.x, y: definition.playerSpawn.y };
  if (!initialPlayerPosition) return fallback;
  const position = { x: initialPlayerPosition[0], y: initialPlayerPosition[2] };
  if (
    !Number.isFinite(position.x) ||
    !Number.isFinite(position.y) ||
    position.x < definition.playerRadius ||
    position.x > definition.background.width - definition.playerRadius ||
    position.y < definition.playerRadius ||
    position.y > definition.background.height - definition.playerRadius
  ) {
    return fallback;
  }
  return position;
};

const getStageMapById = (definition: StageDefinition, mapId: string) => {
  const map = definition.maps.find((candidate) => candidate.id === mapId);
  if (!map) throw new RangeError(`Unknown stage map id: ${mapId}`);
  return map;
};

const getDialogueCharacterIdBySpeakerName = (speakerName: string): DialogueCharacterId =>
  DIALOGUE_PORTRAIT_DEFINITIONS.find((definition) => definition.displayName === speakerName)?.characterId ?? "hero-tamagou";

const getStage2DDialogueSpeakerName = ({
  dialogueSpeakerName,
  lineSpeakerId,
  lineSpeakerName,
  partnerCharacterId,
  portraitDisplayName,
}: {
  dialogueSpeakerName: string;
  lineSpeakerId?: string;
  lineSpeakerName?: string;
  partnerCharacterId?: string;
  portraitDisplayName: string;
}) => {
  if (lineSpeakerName) return lineSpeakerName;
  if (lineSpeakerId === "hero-tamagou") return "タマゴゥ";
  if (lineSpeakerId && lineSpeakerId === partnerCharacterId) return dialogueSpeakerName;
  return portraitDisplayName;
};

const findStage2DDialogueSpeakerNpc = ({
  dialogueId,
  dialogueSpeakerName,
  lineSpeakerId,
  npcs,
  partnerCharacterId,
}: {
  dialogueId: string;
  dialogueSpeakerName: string;
  lineSpeakerId?: string;
  npcs: readonly Stage2DNpcDefinition[];
  partnerCharacterId: string;
}) => {
  if (lineSpeakerId === "hero-tamagou") return null;
  const directNpc = npcs.find((npc) => npc.id === lineSpeakerId);
  if (directNpc) return directNpc;
  const dialogueNpc =
    npcs.find(
      (npc) =>
        npc.dialogueId === dialogueId ||
        npc.preBattleDialogueId === dialogueId ||
        npc.postVictoryDialogueId === dialogueId ||
        npc.postStoryDialogueId === dialogueId ||
        npc.storyEventIds?.includes(dialogueId),
    ) ?? null;
  if (dialogueNpc && (lineSpeakerId === undefined || lineSpeakerId === partnerCharacterId)) return dialogueNpc;
  return npcs.find((npc) => npc.displayName === dialogueSpeakerName) ?? null;
};

const getDialogueById = (
  definition: StageDefinition,
  dialogueId: string,
  overrides?: Stage2DMapDefinition["dialogueOverrides"],
  npcs: readonly Stage2DNpcDefinition[] = [],
): ResolvedStage2DDialogueDefinition => {
  const dialogue = definition.dialogues.find((candidate) => candidate.id === dialogueId);
  if (!dialogue) throw new RangeError(`Unknown stage dialogue id: ${dialogueId}`);
  const resolveLine = (line: string | { speakerId?: DialogueCharacterId; speakerName?: string; text: string; voiceId?: string; reaction?: DialogueReaction }) => {
    const speakerId = typeof line === "string" ? undefined : line.speakerId;
    const speakerNpc = findStage2DDialogueSpeakerNpc({
      dialogueId,
      dialogueSpeakerName: dialogue.speakerName,
      lineSpeakerId: speakerId,
      npcs,
      partnerCharacterId: dialogue.partnerCharacterId ?? "",
    });
    const characterId = speakerId ?? speakerNpc?.id ?? dialogue.partnerCharacterId ?? getDialogueCharacterIdBySpeakerName(dialogue.speakerName);
    const portrait = speakerNpc ? resolveFoodPortrait(speakerNpc.foodId, speakerNpc.displayName) : getDialoguePortraitDefinition(characterId as DialogueCharacterId);
    return {
      speakerId: characterId,
      speakerNpcId: speakerNpc?.id,
      speakerName: getStage2DDialogueSpeakerName({
        dialogueSpeakerName: dialogue.speakerName,
        lineSpeakerId: speakerId,
        lineSpeakerName: typeof line === "string" ? dialogue.speakerName : line.speakerName,
        partnerCharacterId: dialogue.partnerCharacterId,
        portraitDisplayName: speakerNpc?.displayName ?? portrait.displayName,
      }),
      portraitSrc: portrait.portraitSrc,
      text: typeof line === "string" ? line : line.text,
      voiceId: typeof line === "string" ? undefined : line.voiceId,
      reaction: typeof line === "string" ? undefined : line.reaction,
    };
  };
  const override = overrides?.[dialogueId];
  if (override) {
    const speakerName = override.speakerName;
    return {
      id: dialogue.id,
      speakerName,
      lines: override.lines.map((line) =>
        typeof line === "string"
          ? resolveLine({ speakerName, text: line })
          : resolveLine({ ...line, speakerName: line.speakerName ?? speakerName }),
      ),
    };
  }
  return {
    id: dialogue.id,
    speakerName: dialogue.speakerName,
    lines: dialogue.lines.map(resolveLine),
  };
};

const getStoryEventById = (definition: StageDefinition, eventId: string): StageStoryEventDefinition | null =>
  definition.storyEvents?.find((candidate) => candidate.id === eventId) ?? null;

const getAutoStartStoryEventId = ({
  completedStoryEventIds,
  mapId,
  stageDefinition,
  storyProgress,
}: {
  completedStoryEventIds: readonly string[];
  mapId: string;
  stageDefinition: StageDefinition;
  storyProgress?: string;
}) =>
  stageDefinition.storyEvents?.find(
    (event) =>
      event.autoStartMapId === mapId &&
      event.requiredProgress === storyProgress &&
      !completedStoryEventIds.includes(event.id),
  )?.id ?? null;

const useViewportSize = () => {
  const containerRef = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ width: 1, height: 1 });

  const setContainerRef = useCallback((node: HTMLElement | null) => {
    containerRef.current = node;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    setSize({ width: Math.max(1, rect.width), height: Math.max(1, rect.height) });
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setSize({
        width: Math.max(1, entry.contentRect.width),
        height: Math.max(1, entry.contentRect.height),
      });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { setContainerRef, size };
};

const getNearestInteraction = ({
  definition,
  point,
}: {
  definition: Stage2DMapDefinition;
  point: Stage2DPoint;
}): Stage2DInteraction | null => {
  const interactions: Stage2DInteraction[] = [];

  for (const npc of definition.npcs ?? []) {
    const distance = Math.hypot(point.x - npc.position.x, point.y - npc.position.y);
    if (distance <= (npc.interactionRadius ?? 96)) interactions.push({ kind: "npc", id: `npc:${npc.id}`, npc, distance });
  }
  for (const eventPoint of definition.eventPoints ?? []) {
    if (eventPoint.activation !== "interact" || !isPointInsideRect(point, eventPoint.bounds)) continue;
    const center = getRectCenter(eventPoint.bounds);
    interactions.push({ kind: "eventPoint", id: `event:${eventPoint.id}`, eventPoint, distance: Math.hypot(point.x - center.x, point.y - center.y) });
  }
  for (const exit of definition.exits ?? []) {
    if (!isPointInsideRect(point, exit.bounds)) continue;
    const center = getRectCenter(exit.bounds);
    interactions.push({ kind: "exit", id: `exit:${exit.id}`, exit, distance: Math.hypot(point.x - center.x, point.y - center.y) });
  }

  return interactions.sort((a, b) => a.distance - b.distance)[0] ?? null;
};

const Stage2DNpcObject = ({ npc }: { npc: Stage2DNpcDefinition }) => {
  const portrait = resolveFoodPortrait(npc.foodId, npc.displayName);
  const displayScale = npc.displayScale ?? 1;
  const size = 116 * displayScale;
  const shadowWidth = 80 * displayScale;
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: npc.position.x,
        top: npc.position.y,
        transform: "translate(-50%, -100%)",
        zIndex: getStage2DEntityZIndex(npc.position.y),
      }}
    >
      <div
        className="absolute left-1/2 top-full h-4 -translate-x-1/2 -translate-y-2 rounded-full bg-[#3b2414]/20"
        style={{ width: shadowWidth }}
      />
      <div
        aria-label={portrait.displayName}
        className="bg-contain bg-center bg-no-repeat drop-shadow-[0_8px_8px_rgba(59,36,20,0.24)]"
        role="img"
        style={{ backgroundImage: `url(${portrait.portraitSrc})`, height: size, width: size }}
      />
    </div>
  );
};

const Stage2DEnemyObject = ({
  enemy,
  state,
}: {
  enemy: Stage2DEnemyDefinition;
  state: Stage2DEnemyState;
}) => {
  const portrait = resolveFoodPortrait(enemy.foodId, enemy.displayName);
  const size = 108;
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: state.position.x,
        top: state.position.y,
        transform: "translate(-50%, -100%)",
        zIndex: getStage2DEntityZIndex(state.position.y),
      }}
    >
      <div className="absolute left-1/2 top-full h-4 w-20 -translate-x-1/2 -translate-y-2 rounded-full bg-[#3b2414]/24" />
      <div
        aria-label={portrait.displayName}
        className={`bg-contain bg-center bg-no-repeat drop-shadow-[0_8px_8px_rgba(59,36,20,0.26)] ${
          state.mode === "chase" ? "brightness-110" : ""
        }`}
        role="img"
        style={{ backgroundImage: `url(${portrait.portraitSrc})`, height: size, width: size }}
      />
    </div>
  );
};

const CompactStage2DDialoguePanel = ({
  actions,
  dialogue,
  eyebrow,
  onComplete,
  onPageVisible,
}: {
  actions?: ReactNode;
  dialogue: ResolvedStage2DDialogueDefinition;
  eyebrow: string;
  onComplete?: () => void;
  onPageVisible?: (line: ResolvedStage2DDialogueLine, pageIndex: number) => void;
}) => {
  const userVoiceVolumeMultiplier = useAudioChannelMultiplier("voice");
  const [pageState, setPageState] = useState({ dialogueId: dialogue.id, pageIndex: 0 });
  const activeVoiceRef = useRef<HTMLAudioElement | null>(null);
  const activeVoiceGainRef = useRef<ReturnType<typeof connectAudioElementGain> | null>(null);
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const userVoiceVolumeMultiplierRef = useRef(userVoiceVolumeMultiplier);
  const playedVoiceKeysRef = useRef(new Set<string>());
  const pageIndex = pageState.dialogueId === dialogue.id ? pageState.pageIndex : 0;
  const page = dialogue.lines[pageIndex] ?? dialogue.lines[dialogue.lines.length - 1];
  const hasPage = page !== undefined;
  const pageSpeakerId = page?.speakerId;
  const pageVoiceId = page?.voiceId;
  const pageKey = getDialoguePageKey(dialogue.id, page, pageIndex);
  const isLastPage = pageIndex >= dialogue.lines.length - 1;
  const hasActions = actions !== undefined && actions !== null;

  const stopVoice = useCallback(() => {
    activeVoiceRef.current?.pause();
    activeVoiceGainRef.current?.disconnect();
    activeVoiceRef.current = null;
    activeVoiceGainRef.current = null;
  }, []);

  const advance = useCallback(() => {
    if (!isLastPage) {
      setPageState((current) => ({
        dialogueId: dialogue.id,
        pageIndex: Math.min((current.dialogueId === dialogue.id ? current.pageIndex : 0) + 1, dialogue.lines.length - 1),
      }));
      return;
    }
    if (!hasActions) onComplete?.();
  }, [dialogue.id, dialogue.lines.length, hasActions, isLastPage, onComplete]);

  useEffect(() => {
    stopVoice();
    if (!hasPage) return undefined;
    const voiceKey = `${dialogue.id}:${pageIndex}:${pageSpeakerId ?? ""}:${pageVoiceId ?? "generic"}`;
    const playedVoiceKeys = playedVoiceKeysRef.current;
    if (playedVoiceKeys.has(voiceKey)) return undefined;
    const src = resolveDialogueVoiceSrc({
      speakerId: pageSpeakerId,
      voiceId: pageVoiceId,
    });
    if (!src) return undefined;

    const voice = new Audio(src);
    audioContextRef.current ??= createAudioContext();
    const audioContext = audioContextRef.current;
    const voiceMultiplier = userVoiceVolumeMultiplierRef.current;
    voice.volume = clampAudioElementVolume(voiceMasterVolume * (audioContext ? 1 : voiceMultiplier));
    const gainConnection = connectAudioElementGain(voice, audioContext, voiceMultiplier);
    activeVoiceRef.current = voice;
    activeVoiceGainRef.current = gainConnection;
    playedVoiceKeys.add(voiceKey);
    let didStartPlayback = false;
    void voice.play().then(() => {
      didStartPlayback = true;
    }).catch(() => {
      playedVoiceKeys.delete(voiceKey);
      if (activeVoiceRef.current === voice) activeVoiceRef.current = null;
    });
    return () => {
      voice.pause();
      gainConnection.disconnect();
      if (!didStartPlayback) playedVoiceKeys.delete(voiceKey);
      if (activeVoiceRef.current === voice) {
        activeVoiceRef.current = null;
        activeVoiceGainRef.current = null;
      }
    };
  }, [dialogue.id, hasPage, pageSpeakerId, pageVoiceId, pageIndex, stopVoice]);

  useEffect(() => {
    userVoiceVolumeMultiplierRef.current = userVoiceVolumeMultiplier;
    const voice = activeVoiceRef.current;
    if (!voice) return;
    if (activeVoiceGainRef.current?.gainNode) {
      voice.volume = clampAudioElementVolume(voiceMasterVolume);
      activeVoiceGainRef.current.setGain(userVoiceVolumeMultiplier);
    } else {
      voice.volume = clampAudioElementVolume(voiceMasterVolume * userVoiceVolumeMultiplier);
    }
  }, [userVoiceVolumeMultiplier]);

  useEffect(() => () => stopVoice(), [stopVoice]);

  useEffect(() => () => {
    void audioContextRef.current?.close();
    audioContextRef.current = undefined;
  }, []);

  useEffect(() => {
    if (page) onPageVisible?.(page, pageIndex);
  }, [onPageVisible, page, pageIndex, pageKey]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isKeyboardInputTarget(event.target)) return;
      if (!["Enter", " ", "Spacebar", "e", "E"].includes(event.key)) return;
      event.preventDefault();
      advance();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advance]);

  if (!page) return null;

  return (
    <div className={compactDialoguePanelClass} onClick={advance} role="dialog" aria-label={page.speakerName}>
      <div className="grid grid-cols-[4.5rem_1fr] gap-3">
        <div className="relative min-h-[5rem]">
          <div className="absolute bottom-1 left-1/2 h-3 w-14 -translate-x-1/2 rounded-full bg-[#3b2414]/20" />
          <div
            aria-label={page.speakerName}
            className="absolute bottom-2 left-1/2 h-20 w-20 -translate-x-1/2 bg-contain bg-center bg-no-repeat drop-shadow-[0_6px_6px_rgba(59,36,20,0.24)]"
            role="img"
            style={{ backgroundImage: `url(${page.portraitSrc})` }}
          />
        </div>
        <div>
          <p className={compactDialogueEyebrowClass}>{eyebrow}</p>
          <h2 className={compactDialogueTitleClass}>{page.speakerName}</h2>
          <div className={compactDialogueBodyClass}>
            <p className="whitespace-pre-line">{page.text}</p>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[10px] font-black tracking-[0.12em] text-[#90602d]">
          {pageIndex + 1}/{dialogue.lines.length}
        </p>
        {!isLastPage || !hasActions ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              advance();
            }}
            className={compactDialogueButtonClass}
          >
            {isLastPage ? "Close" : "Next"}
          </button>
        ) : null}
      </div>
      {isLastPage && hasActions ? (
        <div className="mt-3" onClick={(event) => event.stopPropagation()}>
          {actions}
        </div>
      ) : null}
    </div>
  );
};

export const Stage2DScene = ({
  completedStoryEventIds = [],
  completedStoryFlagIds = [],
  defeatedBossGateIds = [],
  defeatedEnemySymbolIds = [],
  definition,
  initialDialogueId,
  initialPlayerPosition,
  isInteractionLocked = false,
  onBattleRequest,
  onExplorationSnapshotChange,
  onInitialDialogueComplete,
  onNavigateWorld,
  onStageMapChange,
  onStoryEventComplete,
  openedChestIds = [],
  sparringVictoryIds = [],
  stageDefinition,
  stageId,
  storyObjective,
  storyProgress,
}: Stage2DSceneProps) => {
  const initialPosition = useMemo(() => toInitial2DPosition(definition, initialPlayerPosition), [definition, initialPlayerPosition]);
  const playerPositionRef = useRef<Stage2DPoint>(initialPosition);
  const playerElementRef = useRef<HTMLDivElement | null>(null);
  const playerVisualElementRef = useRef<HTMLDivElement | null>(null);
  const backgroundCameraLayerRef = useRef<HTMLDivElement | null>(null);
  const worldElementRef = useRef<HTMLDivElement | null>(null);
  const foregroundCameraLayerRef = useRef<HTMLDivElement | null>(null);
  const interactionPromptElementRef = useRef<HTMLDivElement | null>(null);
  const dialogueReactionElementRef = useRef<HTMLDivElement | null>(null);
  const nearestInteractionRef = useRef<Stage2DInteraction | null>(null);
  const activeDialogueReactionLineRef = useRef<ResolvedStage2DDialogueLine | null>(null);
  const lastVisibleDialoguePageKeyRef = useRef<string | null>(null);
  const cameraPositionRef = useRef<Stage2DPoint>({ x: 0, y: 0 });
  const isCameraInitializedRef = useRef(false);
  const lastVisualStyleRef = useRef({
    interactionPromptDisplay: "",
    interactionPromptTransform: "",
    dialogueReactionDisplay: "",
    dialogueReactionTransform: "",
    playerTransform: "",
    playerVisualTransform: "",
    playerZIndex: "",
    worldTransform: "",
  });
  const pressedKeysRef = useRef(new Set<string>());
  const facingRef = useRef<Stage2DFacing>(definition.playerSpawn.facing);
  const animationFrameRef = useRef<number | null>(null);
  const previousFrameTimeRef = useRef<number | null>(null);
  const triggeredAutoEventIdsRef = useRef(new Set<string>());
  const activeExitIdRef = useRef<string | null>(null);
  const [facing, setFacing] = useState<Stage2DFacing>(definition.playerSpawn.facing);
  const [isPlayerMoving, setIsPlayerMoving] = useState(false);
  const [walkMask, setWalkMask] = useState<Stage2DWalkMask | null>(null);
  const [enemyStates, setEnemyStates] = useState<Stage2DEnemyState[]>(() =>
    createInitialStage2DEnemyStates(definition.enemies ?? [], defeatedEnemySymbolIds),
  );
  const enemyStatesRef = useRef(enemyStates);
  const [nearestInteraction, setNearestInteraction] = useState<Stage2DInteraction | null>(null);
  const [activeDialogueReaction, setActiveDialogueReaction] = useState<{
    key: string;
    line: ResolvedStage2DDialogueLine;
  } | null>(null);
  const [openedDialogueId, setOpenedDialogueId] = useState<string | null>(initialDialogueId ?? null);
  const [openedExitId, setOpenedExitId] = useState<string | null>(null);
  const [openedSparringNpcId, setOpenedSparringNpcId] = useState<string | null>(null);
  const [openedBossGateId, setOpenedBossGateId] = useState<string | null>(null);
  const [openedStoryChoice, setOpenedStoryChoice] = useState<StageStoryEventChoiceDefinition | null>(null);
  const [pendingBattleRequestId, setPendingBattleRequestId] = useState<string | null>(null);
  const [openedStoryEventId, setOpenedStoryEventId] = useState<string | null>(() =>
    getAutoStartStoryEventId({
      completedStoryEventIds,
      mapId: definition.mapId,
      stageDefinition,
      storyProgress,
    }),
  );
  const { setContainerRef, size } = useViewportSize();
  const scale = Math.max(size.height / definition.background.height, 1);
  const viewportWidth = size.width / scale;
  const viewportHeight = size.height / scale;
  const cameraX = resolveStage2DCameraAxis({
    mapSize: definition.background.width,
    playerPosition: initialPosition.x,
    viewportSize: viewportWidth,
  });
  const cameraY = resolveStage2DCameraAxis({
    mapSize: definition.background.height,
    playerPosition: initialPosition.y,
    viewportSize: viewportHeight,
  });
  const playerPerspectiveScale =
    definition.playerPerspective?.enabled === false ? 1 : resolvePlayerPerspectiveScale(definition, initialPosition.y);
  const playerVisualScale = (definition.playerScale ?? 1) * playerPerspectiveScale;
  const currentStageMap = useMemo(() => getStageMapById(stageDefinition, definition.mapId), [definition.mapId, stageDefinition]);
  const visibleNpcs = useMemo(
    () => (definition.npcs ?? []).filter((npc) => !npc.hiddenWhenStoryFlagId || !completedStoryFlagIds.includes(npc.hiddenWhenStoryFlagId)),
    [completedStoryFlagIds, definition.npcs],
  );
  const visibleDefinition = useMemo(
    () => ({
      ...definition,
      npcs: visibleNpcs,
    }),
    [definition, visibleNpcs],
  );
  const getMapDialogueById = useCallback(
    (dialogueId: string) => getDialogueById(stageDefinition, dialogueId, definition.dialogueOverrides, visibleNpcs),
    [definition.dialogueOverrides, stageDefinition, visibleNpcs],
  );
  const openedDialogue = openedDialogueId ? getMapDialogueById(openedDialogueId) : null;
  const openedExit = openedExitId ? (definition.exits ?? []).find((exit) => exit.id === openedExitId) ?? null : null;
  const openedSparringNpc = openedSparringNpcId ? visibleNpcs.find((npc) => npc.id === openedSparringNpcId) ?? null : null;
  const openedSparringDialogue = openedSparringNpc
    ? getMapDialogueById(openedSparringNpc.preBattleDialogueId ?? openedSparringNpc.dialogueId ?? "")
    : null;
  const openedBossGate = openedBossGateId ? currentStageMap.inspectPoints.find((point) => point.id === openedBossGateId) ?? null : null;
  const openedBossGateDialogue = openedBossGate
    ? getMapDialogueById(
        openedBossGate.postStoryDialogueId &&
          openedBossGate.postStoryRequiredFlagId &&
          completedStoryFlagIds.includes(openedBossGate.postStoryRequiredFlagId)
          ? openedBossGate.postStoryDialogueId
          : openedBossGate.dialogueId,
      )
    : null;
  const openedStoryEvent = openedStoryEventId ? getStoryEventById(stageDefinition, openedStoryEventId) : null;
  const openedStoryDialogue = openedStoryEvent ? getMapDialogueById(openedStoryChoice?.dialogueId ?? openedStoryEvent.dialogueId) : null;
  const isPlayerLocked =
    isInteractionLocked ||
    openedDialogue !== null ||
    openedExit !== null ||
    openedSparringNpc !== null ||
    openedBossGate !== null ||
    openedStoryEvent !== null ||
    pendingBattleRequestId !== null;
  const worldStyle = {
    backfaceVisibility: "hidden",
    contain: "layout paint style",
    height: definition.background.height,
    transform: `translate3d(${-cameraX * scale}px, ${-cameraY * scale}px, 0) scale(${scale})`,
    width: definition.background.width,
  } satisfies CSSProperties;

  const updateStage2DVisuals = useCallback(
    (position: Stage2DPoint, nextFacing: Stage2DFacing, deltaSeconds = 0): Stage2DVisualUpdateMetrics => {
      const worldScale = Math.max(size.height / definition.background.height, 1);
      const nextViewportWidth = size.width / worldScale;
      const nextViewportHeight = size.height / worldScale;
      const targetCameraX = resolveStage2DCameraTargetAxis({
        mapSize: definition.background.width,
        playerPosition: position.x,
        viewportSize: nextViewportWidth,
      });
      const targetCameraY = resolveStage2DCameraTargetAxis({
        mapSize: definition.background.height,
        playerPosition: position.y,
        viewportSize: nextViewportHeight,
      });
      const proposedCamera = isCameraInitializedRef.current
        ? {
            x: smoothStage2DCameraAxis({
              current: cameraPositionRef.current.x,
              deltaSeconds,
              isFixed: targetCameraX.isFixed,
              target: targetCameraX.position,
            }),
            y: smoothStage2DCameraAxis({
              current: cameraPositionRef.current.y,
              deltaSeconds,
              isFixed: targetCameraY.isFixed,
              target: targetCameraY.position,
            }),
          }
        : { x: targetCameraX.position, y: targetCameraY.position };
      const debugWindow = getStage2DDebugWindow();
      const nextCamera = debugWindow?.__stage2dCameraFixed === true && isCameraInitializedRef.current
        ? cameraPositionRef.current
        : debugWindow?.__stage2dCameraSmoothingDisabled === true
          ? { x: targetCameraX.position, y: targetCameraY.position }
          : proposedCamera;
      cameraPositionRef.current = nextCamera;
      isCameraInitializedRef.current = true;
      const nextPerspectiveScale =
        definition.playerPerspective?.enabled === false ? 1 : resolvePlayerPerspectiveScale(definition, position.y);
      const nextPlayerScale = (definition.playerScale ?? 1) * nextPerspectiveScale;

      const nextWorldTransform = `translate3d(${-nextCamera.x * worldScale}px, ${-nextCamera.y * worldScale}px, 0) scale(${worldScale})`;
      let cameraTransformChanged = false;
      if (lastVisualStyleRef.current.worldTransform !== nextWorldTransform) {
        for (const element of [backgroundCameraLayerRef.current, worldElementRef.current, foregroundCameraLayerRef.current]) {
          if (element) element.style.transform = nextWorldTransform;
        }
        lastVisualStyleRef.current.worldTransform = nextWorldTransform;
        cameraTransformChanged = true;
      }
      const interactionAnchor = getStage2DInteractionAnchor(nearestInteractionRef.current);
      const nextInteractionPromptDisplay = interactionAnchor ? "block" : "none";
      const nextInteractionPromptTransform = interactionAnchor
        ? `translate3d(${(interactionAnchor.x - nextCamera.x) * worldScale}px, ${(interactionAnchor.y - nextCamera.y) * worldScale}px, 0) translate(-50%, -100%)`
        : "";
      if (
        interactionPromptElementRef.current &&
        lastVisualStyleRef.current.interactionPromptDisplay !== nextInteractionPromptDisplay
      ) {
        interactionPromptElementRef.current.style.display = nextInteractionPromptDisplay;
        lastVisualStyleRef.current.interactionPromptDisplay = nextInteractionPromptDisplay;
      }
      if (
        interactionPromptElementRef.current &&
        interactionAnchor &&
        lastVisualStyleRef.current.interactionPromptTransform !== nextInteractionPromptTransform
      ) {
        interactionPromptElementRef.current.style.transform = nextInteractionPromptTransform;
        lastVisualStyleRef.current.interactionPromptTransform = nextInteractionPromptTransform;
      }
      const dialogueReactionAnchor = getStage2DDialogueReactionAnchor({
        line: activeDialogueReactionLineRef.current,
        npcs: visibleNpcs,
        playerPosition: position,
      });
      const nextDialogueReactionDisplay = dialogueReactionAnchor ? "block" : "none";
      const nextDialogueReactionTransform = dialogueReactionAnchor
        ? `translate3d(${(dialogueReactionAnchor.x - nextCamera.x) * worldScale}px, ${(dialogueReactionAnchor.y - nextCamera.y) * worldScale}px, 0) translate(-50%, -100%)`
        : "";
      if (
        dialogueReactionElementRef.current &&
        lastVisualStyleRef.current.dialogueReactionDisplay !== nextDialogueReactionDisplay
      ) {
        dialogueReactionElementRef.current.style.display = nextDialogueReactionDisplay;
        lastVisualStyleRef.current.dialogueReactionDisplay = nextDialogueReactionDisplay;
      }
      if (
        dialogueReactionElementRef.current &&
        dialogueReactionAnchor &&
        lastVisualStyleRef.current.dialogueReactionTransform !== nextDialogueReactionTransform
      ) {
        dialogueReactionElementRef.current.style.transform = nextDialogueReactionTransform;
        lastVisualStyleRef.current.dialogueReactionTransform = nextDialogueReactionTransform;
      }
      const nextPlayerTransform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      const nextPlayerVisualTransform = `translate(-50%, -100%) scale(${nextPlayerScale}) scaleX(${nextFacing === "left" ? -1 : 1})`;
      const nextPlayerZIndex = String(getStage2DEntityZIndex(position.y));
      if (playerElementRef.current && lastVisualStyleRef.current.playerTransform !== nextPlayerTransform) {
        playerElementRef.current.style.transform = nextPlayerTransform;
        lastVisualStyleRef.current.playerTransform = nextPlayerTransform;
      }
      if (playerElementRef.current && lastVisualStyleRef.current.playerZIndex !== nextPlayerZIndex) {
        playerElementRef.current.style.zIndex = nextPlayerZIndex;
        lastVisualStyleRef.current.playerZIndex = nextPlayerZIndex;
      }
      if (playerVisualElementRef.current && lastVisualStyleRef.current.playerVisualTransform !== nextPlayerVisualTransform) {
        playerVisualElementRef.current.style.transform = nextPlayerVisualTransform;
        lastVisualStyleRef.current.playerVisualTransform = nextPlayerVisualTransform;
      }
      return {
        cameraTransformChanged,
        cameraX: nextCamera.x,
        cameraY: nextCamera.y,
        playerScreenX: position.x - nextCamera.x,
        playerScreenY: position.y - nextCamera.y,
        targetCameraX: targetCameraX.position,
        targetCameraY: targetCameraY.position,
      };
    },
    [definition, size.height, size.width, visibleNpcs],
  );

  const canStartStoryEvent = useCallback(
    (event: StageStoryEventDefinition | null): event is StageStoryEventDefinition =>
      event !== null &&
      event.requiredProgress === storyProgress &&
      !completedStoryEventIds.includes(event.id) &&
      (!event.requiredFlagIds || event.requiredFlagIds.every((flagId) => completedStoryFlagIds.includes(flagId))),
    [completedStoryEventIds, completedStoryFlagIds, storyProgress],
  );

  const startStoryEvent = useCallback(
    (eventId: string) => {
      const storyEvent = getStoryEventById(stageDefinition, eventId);
      if (!canStartStoryEvent(storyEvent)) return false;
      setOpenedStoryEventId(storyEvent.id);
      setOpenedStoryChoice(null);
      return true;
    },
    [canStartStoryEvent, stageDefinition],
  );
  const startStoryTrigger = useCallback(
    (trigger: { eventId?: string; eventIds?: readonly string[] } | undefined) => {
      if (!trigger) return false;
      const eventIds = trigger.eventIds ?? (trigger.eventId ? [trigger.eventId] : []);
      return eventIds.some((eventId) => startStoryEvent(eventId));
    },
    [startStoryEvent],
  );

  const requestStoryEventBattle = (storyEvent: StageStoryEventDefinition) => {
    if (!onBattleRequest || pendingBattleRequestId || !storyEvent.battleEncounterId) return false;
    const enemySymbolId = storyEvent.battleEnemySymbolId ?? storyEvent.id;
    setPendingBattleRequestId(storyEvent.id);
    onBattleRequest(createStageBattleRequest({
      battleSource: "sparring",
      defeatedBossGateIds,
      defeatedEnemySymbolIds,
      encounterId: storyEvent.battleEncounterId,
      enemySymbolId,
      mapId: definition.mapId,
      openedChestIds,
      playerPosition: [playerPositionRef.current.x, 0, playerPositionRef.current.y],
      sparringVictoryIds,
      stageId,
    }));
    return true;
  };

  const closeStoryEvent = () => {
    if (openedStoryEvent?.battleEncounterId) {
      if (requestStoryEventBattle(openedStoryEvent)) {
        setOpenedStoryEventId(null);
        setOpenedStoryChoice(null);
      }
      return;
    }
    const eventId = openedStoryEvent?.id ?? null;
    const shouldComplete = openedStoryEvent ? !openedStoryEvent.choices || openedStoryChoice?.completesEvent === true : false;
    setOpenedStoryEventId(null);
    setOpenedStoryChoice(null);
    if (eventId && shouldComplete) onStoryEventComplete?.(eventId);
  };

  const closeOpenedDialogue = () => {
    const wasInitialDialogue = openedDialogueId !== null && openedDialogueId === initialDialogueId;
    setOpenedDialogueId(null);
    if (wasInitialDialogue) onInitialDialogueComplete?.();
  };

  const hasNpcVictory = useCallback(
    (npc: Stage2DNpcDefinition) =>
      sparringVictoryIds.includes(npc.id) ||
      (npc.storyVictoryFlagId ? completedStoryFlagIds.includes(npc.storyVictoryFlagId) : false),
    [completedStoryFlagIds, sparringVictoryIds],
  );

  const hasInspectPointVictory = useCallback(
    (point: StageInspectPointDefinition) =>
      defeatedBossGateIds.includes(point.id) ||
      (point.storyVictoryFlagId ? completedStoryFlagIds.includes(point.storyVictoryFlagId) : false),
    [completedStoryFlagIds, defeatedBossGateIds],
  );

  const isNpcBattleAvailable = useCallback(
    (npc: Stage2DNpcDefinition) =>
      Boolean(npc.battleEncounterId) &&
      !hasNpcVictory(npc) &&
      (!npc.battleRequiredProgress || npc.battleRequiredProgress === storyProgress),
    [hasNpcVictory, storyProgress],
  );

  const navigateExit = useCallback(
    (exit: Stage2DExitDefinition) => {
      if (exit.destinationMapId === "recipe-map") {
        onNavigateWorld("recipe-map");
        return;
      }
      onStageMapChange(exit.destinationMapId, exit.destinationSpawnId);
    },
    [onNavigateWorld, onStageMapChange],
  );

  const handleInteract = useCallback(() => {
    if (!nearestInteraction || isPlayerLocked) return;
    if (nearestInteraction.kind === "exit") {
      const exit = nearestInteraction.exit;
      if (exit.requiredStoryFlagId && !completedStoryFlagIds.includes(exit.requiredStoryFlagId)) {
        if (exit.lockedDialogueId) setOpenedDialogueId(exit.lockedDialogueId);
        return;
      }
      if (exit.confirmBeforeMove === true) {
        setOpenedExitId(exit.id);
        return;
      }
      navigateExit(exit);
      return;
    }

    if (nearestInteraction.kind === "npc") {
      const npc = nearestInteraction.npc;
      if (npc.storyEventIds?.some((eventId) => startStoryEvent(eventId))) return;
      if (isNpcBattleAvailable(npc)) {
        setOpenedSparringNpcId(npc.id);
        return;
      }
      setOpenedDialogueId(
        npc.postVictoryDialogueId && hasNpcVictory(npc)
          ? npc.postVictoryDialogueId
          : npc.postStoryDialogueId &&
              npc.postStoryRequiredFlagId &&
              completedStoryFlagIds.includes(npc.postStoryRequiredFlagId)
            ? npc.postStoryDialogueId
          : npc.dialogueId ?? null,
      );
      return;
    }

    const storyEvent = getStoryEventById(stageDefinition, nearestInteraction.eventPoint.eventId);
    if (storyEvent && startStoryEvent(storyEvent.id)) return;
    const inspectPoint = currentStageMap.inspectPoints.find((point) => point.id === nearestInteraction.eventPoint.eventId);
    if (inspectPoint) {
      if (startStoryTrigger(inspectPoint.storyTrigger)) return;
      if (inspectPoint.battleEncounterId) {
        const isVictorious = hasInspectPointVictory(inspectPoint);
        setOpenedDialogueId(
          inspectPoint.postVictoryDialogueId && isVictorious
            ? inspectPoint.postVictoryDialogueId
            : inspectPoint.postStoryDialogueId &&
                inspectPoint.postStoryRequiredFlagId &&
                completedStoryFlagIds.includes(inspectPoint.postStoryRequiredFlagId)
              ? inspectPoint.postStoryDialogueId
            : null,
        );
        if (isVictorious) return;
        if (inspectPoint.postStoryRequiredFlagId && !completedStoryFlagIds.includes(inspectPoint.postStoryRequiredFlagId)) return;
        setOpenedBossGateId(inspectPoint.id);
        return;
      }
      setOpenedDialogueId(
        inspectPoint.postStoryDialogueId &&
          inspectPoint.postStoryRequiredFlagId &&
          completedStoryFlagIds.includes(inspectPoint.postStoryRequiredFlagId)
          ? inspectPoint.postStoryDialogueId
          : inspectPoint.dialogueId,
      );
      return;
    }
    const dialogue = stageDefinition.dialogues.find((candidate) => candidate.id === nearestInteraction.eventPoint.eventId);
    if (dialogue) setOpenedDialogueId(dialogue.id);
  }, [
    completedStoryFlagIds,
    currentStageMap.inspectPoints,
    hasNpcVictory,
    hasInspectPointVictory,
    isNpcBattleAvailable,
    isPlayerLocked,
    navigateExit,
    nearestInteraction,
    setOpenedBossGateId,
    setOpenedDialogueId,
    setOpenedExitId,
    setOpenedSparringNpcId,
    stageDefinition,
    startStoryEvent,
    startStoryTrigger,
  ]);

  useEffect(() => {
    let isActive = true;
    createStage2DWalkMask(definition.walkMask)
      .then((nextWalkMask) => {
        if (isActive) setWalkMask(nextWalkMask);
      })
      .catch(() => {
        if (isActive) setWalkMask(null);
      });
    return () => {
      isActive = false;
    };
  }, [definition.walkMask]);

  useLayoutEffect(() => {
    lastVisualStyleRef.current = {
      playerTransform: "",
      playerVisualTransform: "",
      playerZIndex: "",
      worldTransform: "",
      interactionPromptDisplay: "",
      interactionPromptTransform: "",
      dialogueReactionDisplay: "",
      dialogueReactionTransform: "",
    };
    isCameraInitializedRef.current = false;
    updateStage2DVisuals(playerPositionRef.current, facingRef.current);
  }, [definition.mapId, updateStage2DVisuals]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isKeyboardInputTarget(event.target)) return;
      const key = event.key.toLowerCase();
      if (key === "e" || key === "enter" || key === " ") {
        event.preventDefault();
        handleInteract();
        return;
      }
      if (!movementKeys.has(key)) return;
      event.preventDefault();
      pressedKeysRef.current.add(key);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!movementKeys.has(key)) return;
      event.preventDefault();
      pressedKeysRef.current.delete(key);
    };

    const handleWindowBlur = () => {
      pressedKeysRef.current.clear();
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp, { passive: false });
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [handleInteract]);

  useEffect(() => {
    const tick = (time: number) => {
      const frameStart = typeof performance === "undefined" ? time : performance.now();
      const previousTime = previousFrameTimeRef.current ?? time;
      previousFrameTimeRef.current = time;
      const delta = Math.min(0.05, (time - previousTime) / 1000);

      if (isPlayerLocked) pressedKeysRef.current.clear();

      const movement = isPlayerLocked
        ? { x: 0, y: 0 }
        : applyVerticalMovementWeight(getMovementFromKeys(pressedKeysRef.current), definition.verticalSpeedMultiplier ?? 0.5);
      const playerMoveSpeed = definition.playerSpeedPixelsPerSecond * (definition.playerMoveSpeedMultiplier ?? 1);
      const isMoving = movement.x !== 0 || movement.y !== 0;
      setIsPlayerMoving((current) => (current === isMoving ? current : isMoving));
      const nextFacing = resolveFacing(movement, facingRef.current);
      if (nextFacing !== facingRef.current) {
        facingRef.current = nextFacing;
        setFacing(nextFacing);
      }

      if (isMoving) {
        const current = playerPositionRef.current;
        const next = resolveNextPosition({
          current,
          next: {
            x: current.x + movement.x * playerMoveSpeed * delta,
            y: current.y + movement.y * playerMoveSpeed * delta,
          },
          playerRadius: definition.playerRadius,
          walkMask,
        });
        if (next.x !== current.x || next.y !== current.y) playerPositionRef.current = next;
      }
      let visualMetrics: Stage2DVisualUpdateMetrics | null = null;

      if (!isPlayerLocked && walkMask && (definition.enemies?.length ?? 0) > 0) {
        let battleEnemyId: string | null = null;
        const currentPositionAfterMove = playerPositionRef.current;
        const isPlayerInSafeArea = isStage2DPointInsideSafeArea(currentPositionAfterMove, definition.safeAreas ?? []);
        const activeEnemyDefinitions = (definition.enemies ?? []).filter(
          (enemy) => !defeatedEnemySymbolIds.includes(enemy.id),
        );
        const nextEnemyStates = activeEnemyDefinitions.map((enemy) => {
          const state = enemyStatesRef.current.find((candidate) => candidate.id === enemy.id) ?? {
            id: enemy.id,
            mode: "idle" as const,
            position: { ...enemy.spawnPosition },
          };
          const nextState = updateStage2DEnemyState({
            deltaSeconds: delta,
            enemy,
            playerPosition: currentPositionAfterMove,
            safeAreas: definition.safeAreas ?? [],
            state,
            walkMask,
          });
          const contactDistance = Math.hypot(
            currentPositionAfterMove.x - nextState.position.x,
            currentPositionAfterMove.y - nextState.position.y,
          );
          if (!battleEnemyId && !isPlayerInSafeArea && contactDistance <= definition.playerRadius + enemy.contactRadius) {
            battleEnemyId = enemy.id;
          }
          return nextState;
        });

        if (!areStage2DEnemyStatesEqual(enemyStatesRef.current, nextEnemyStates)) {
          enemyStatesRef.current = nextEnemyStates;
          setEnemyStates(nextEnemyStates);
        }

        const battleEnemy = battleEnemyId
          ? definition.enemies?.find((enemy) => enemy.id === battleEnemyId) ?? null
          : null;
        if (battleEnemy && onBattleRequest) {
          setPendingBattleRequestId(battleEnemy.id);
          onBattleRequest(createStageBattleRequest({
            battleSource: "enemy-symbol",
            defeatedBossGateIds,
            defeatedEnemySymbolIds,
            encounterId: battleEnemy.encounterId,
            enemySymbolId: battleEnemy.id,
            mapId: definition.mapId,
            openedChestIds,
            playerPosition: [currentPositionAfterMove.x, 0, currentPositionAfterMove.y],
            sparringVictoryIds,
            stageId,
          }));
        }
      }

      const currentPosition = playerPositionRef.current;
      const currentExit = !isPlayerLocked
        ? (definition.exits ?? []).find((exit) => isPointInsideRect(currentPosition, exit.bounds))
        : undefined;
      if (!currentExit) {
        activeExitIdRef.current = null;
      } else if (activeExitIdRef.current !== currentExit.id) {
        activeExitIdRef.current = currentExit.id;
        if (currentExit.requiredStoryFlagId && !completedStoryFlagIds.includes(currentExit.requiredStoryFlagId)) {
          if (currentExit.lockedDialogueId) setOpenedDialogueId(currentExit.lockedDialogueId);
        } else if (currentExit.confirmBeforeMove === true) {
          setOpenedExitId(currentExit.id);
        } else {
          navigateExit(currentExit);
        }
      }

      const autoEvent = !isPlayerLocked
        ? (definition.eventPoints ?? []).find(
            (eventPoint) =>
              eventPoint.activation === "auto" &&
              isPointInsideRect(currentPosition, eventPoint.bounds) &&
              !triggeredAutoEventIdsRef.current.has(eventPoint.id),
          )
        : undefined;
      if (autoEvent) {
        triggeredAutoEventIdsRef.current.add(autoEvent.id);
        startStoryEvent(autoEvent.eventId);
      }

      const nearest = isPlayerLocked ? null : getNearestInteraction({ definition: visibleDefinition, point: currentPosition });
      nearestInteractionRef.current = nearest;
      setNearestInteraction((current) => (current?.id === nearest?.id ? current : nearest));
      visualMetrics = updateStage2DVisuals(playerPositionRef.current, facingRef.current, delta);
      const debugWindow = getStage2DDebugWindow();
      if (debugWindow && visualMetrics) {
        const previousMetrics = debugWindow.__stage2dCameraDebug;
        const frameDuration = Math.max(0, performance.now() - frameStart);
        debugWindow.__stage2dCameraDebug = {
          cameraTransformWrites: (previousMetrics?.cameraTransformWrites ?? 0) + (visualMetrics.cameraTransformChanged ? 1 : 0),
          droppedFrames: (previousMetrics?.droppedFrames ?? 0) + (delta > 1 / 45 ? 1 : 0),
          frameCount: (previousMetrics?.frameCount ?? 0) + 1,
          lastCameraX: visualMetrics.cameraX,
          lastCameraY: visualMetrics.cameraY,
          lastDeltaMs: delta * 1000,
          lastFrameDurationMs: frameDuration,
          lastPlayerScreenX: visualMetrics.playerScreenX,
          lastPlayerScreenY: visualMetrics.playerScreenY,
          lastPlayerWorldX: currentPosition.x,
          lastPlayerWorldY: currentPosition.y,
          lastTargetCameraX: visualMetrics.targetCameraX,
          lastTargetCameraY: visualMetrics.targetCameraY,
          movingCameraFrames: (previousMetrics?.movingCameraFrames ?? 0) +
            (Math.abs(visualMetrics.cameraX - (previousMetrics?.lastCameraX ?? visualMetrics.cameraX)) > CAMERA_SNAP_EPSILON ||
            Math.abs(visualMetrics.cameraY - (previousMetrics?.lastCameraY ?? visualMetrics.cameraY)) > CAMERA_SNAP_EPSILON
              ? 1
              : 0),
        };
      }
      animationFrameRef.current = window.requestAnimationFrame(tick);
    };

    animationFrameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (animationFrameRef.current !== null) window.cancelAnimationFrame(animationFrameRef.current);
      previousFrameTimeRef.current = null;
    };
  }, [
    completedStoryFlagIds,
    defeatedBossGateIds,
    defeatedEnemySymbolIds,
    definition,
    isPlayerLocked,
    navigateExit,
    onBattleRequest,
    openedChestIds,
    sparringVictoryIds,
    stageId,
    startStoryEvent,
    updateStage2DVisuals,
    visibleDefinition,
    walkMask,
  ]);

  useEffect(() => {
    if (!onExplorationSnapshotChange) return undefined;
    const emitSnapshot = () => {
      const position = playerPositionRef.current;
      onExplorationSnapshotChange({
        stageId,
        currentMapId: definition.mapId,
        playerPosition: [position.x, 0, position.y],
        defeatedEnemySymbolIds: [...defeatedEnemySymbolIds],
        openedChestIds: [...openedChestIds],
        sparringVictoryIds: [...sparringVictoryIds],
        defeatedBossGateIds: [...defeatedBossGateIds],
      });
    };

    emitSnapshot();
    const intervalId = window.setInterval(emitSnapshot, 500);
    return () => window.clearInterval(intervalId);
  }, [
    defeatedBossGateIds,
    defeatedEnemySymbolIds,
    definition.mapId,
    onExplorationSnapshotChange,
    openedChestIds,
    sparringVictoryIds,
    stageId,
  ]);

  const confirmExit = (exit: Stage2DExitDefinition) => {
    navigateExit(exit);
  };

  const requestBattle = (npc: Stage2DNpcDefinition) => {
    if (!onBattleRequest || pendingBattleRequestId || !npc.battleEncounterId) return;
    setPendingBattleRequestId(npc.id);
    onBattleRequest(createStageBattleRequest({
      battleSource: "sparring",
      defeatedBossGateIds,
      defeatedEnemySymbolIds,
      encounterId: npc.battleEncounterId,
      enemySymbolId: npc.id,
      mapId: definition.mapId,
      openedChestIds,
      playerPosition: [playerPositionRef.current.x, 0, playerPositionRef.current.y],
      sparringVictoryIds,
      stageId,
    }));
  };

  const requestBossGateBattle = (point: StageInspectPointDefinition) => {
    if (!onBattleRequest || pendingBattleRequestId || !point.battleEncounterId) return;
    setPendingBattleRequestId(point.id);
    onBattleRequest(createStageBattleRequest({
      battleSource: "boss-gate",
      bossGateId: point.id,
      defeatedBossGateIds,
      defeatedEnemySymbolIds,
      encounterId: point.battleEncounterId,
      enemySymbolId: point.id,
      mapId: definition.mapId,
      openedChestIds,
      playerPosition: [playerPositionRef.current.x, 0, playerPositionRef.current.y],
      sparringVictoryIds,
      stageClearDefinitionId: point.stageClearDefinitionId,
      stageId,
    }));
  };

  const getInteractionPrompt = (interaction: Stage2DInteraction) => {
    if (interaction.kind === "npc") return isNpcBattleAvailable(interaction.npc) ? "勝負" : "話す";
    if (interaction.kind === "eventPoint") return "調べる";
    return null;
  };

  const interactionPromptLabel = nearestInteraction ? getInteractionPrompt(nearestInteraction) : null;
  const handleDialoguePageVisible = useCallback((line: ResolvedStage2DDialogueLine, pageIndex: number) => {
    const nextPageKey = getDialoguePageKey(openedDialogue?.id ?? openedStoryDialogue?.id ?? openedSparringDialogue?.id ?? openedBossGateDialogue?.id ?? "", line, pageIndex);
    if (lastVisibleDialoguePageKeyRef.current === nextPageKey) return;
    lastVisibleDialoguePageKeyRef.current = nextPageKey;

    if (!line.reaction) {
      activeDialogueReactionLineRef.current = null;
      setActiveDialogueReaction((current) => (current === null ? current : null));
      return;
    }
    const nextReactionKey = `${line.speakerId}:${pageIndex}:${line.text}`;
    activeDialogueReactionLineRef.current = line;
    setActiveDialogueReaction((current) => (
      current?.key === nextReactionKey ? current : { key: nextReactionKey, line }
    ));
    updateStage2DVisuals(playerPositionRef.current, facingRef.current);
  }, [openedBossGateDialogue?.id, openedDialogue?.id, openedSparringDialogue?.id, openedStoryDialogue?.id, updateStage2DVisuals]);

  return (
    <section
      ref={setContainerRef}
      className="relative h-full w-full overflow-hidden bg-[#f3bfd1]"
      aria-label="Stage 2D map"
    >
      <div
        ref={backgroundCameraLayerRef}
        aria-hidden="true"
        className="absolute left-0 top-0 origin-top-left transform-gpu will-change-transform"
        style={worldStyle}
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${definition.background.src})` }}
        />
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_78%,transparent_0,transparent_45%,rgba(76,36,18,0.08)_100%)]" />
      </div>

      <div ref={worldElementRef} className="absolute left-0 top-0 origin-top-left transform-gpu will-change-transform" style={worldStyle}>
        {visibleNpcs.map((npc) => <Stage2DNpcObject key={npc.id} npc={npc} />)}
        {enemyStates.map((state) => {
          const enemy = definition.enemies?.find((candidate) => candidate.id === state.id);
          return enemy ? <Stage2DEnemyObject key={state.id} enemy={enemy} state={state} /> : null;
        })}
        <Stage2DPlayer
          elementRef={playerElementRef}
          facing={facing}
          isMoving={isPlayerMoving}
          position={initialPosition}
          scale={playerVisualScale}
          visualElementRef={playerVisualElementRef}
        />
      </div>

      {definition.foreground ? (
        <div
          ref={foregroundCameraLayerRef}
          aria-hidden="true"
          className="absolute left-0 top-0 origin-top-left pointer-events-none transform-gpu will-change-transform"
          style={{ ...worldStyle, zIndex: 100000 }}
        >
          <div
            className="absolute left-0 top-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${definition.foreground.src})`,
              height: definition.foreground.height,
              width: definition.foreground.width,
            }}
          />
        </div>
      ) : null}

      {storyObjective ? (
        <div className="absolute left-4 top-4 max-w-[min(26rem,calc(100%-2rem))] rounded-[20px] border-[3px] border-[#6b4424] bg-[#fff4d4]/95 px-5 py-3 text-[#3b2414] shadow-[0_5px_0_rgba(107,68,36,0.35)]">
          <p className="text-xs font-black tracking-[0.16em] text-[#90602d]">Objective</p>
          <p className="mt-1 text-sm font-black leading-6">{storyObjective}</p>
        </div>
      ) : null}

      {interactionPromptLabel ? (
        <div
          ref={interactionPromptElementRef}
          className="absolute left-0 top-0 rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1.5 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)] will-change-transform"
          style={{ display: "none" }}
        >
          {interactionPromptLabel}
        </div>
      ) : null}

      {activeDialogueReaction ? (
        <div
          key={activeDialogueReaction.key}
          ref={dialogueReactionElementRef}
          className="pointer-events-none absolute left-0 top-0 z-[130] will-change-transform"
          style={{ display: "none" }}
        >
          <style>{`
            @keyframes stage2d-dialogue-reaction {
              0% { opacity: 0; transform: scale(0.3) translateY(0.35rem); }
              18% { opacity: 1; transform: scale(1.16) translateY(-0.15rem); }
              42% { opacity: 1; transform: scale(1) translateY(-0.45rem); }
              100% { opacity: 0; transform: scale(0.92) translateY(-1.05rem); }
            }
          `}</style>
          <div className="rounded-full border-2 border-[#6b4424] bg-[#fff7d8] px-3 py-1 text-xl font-black leading-none text-[#3b2414] shadow-[0_4px_0_rgba(107,68,36,0.34)] animate-[stage2d-dialogue-reaction_760ms_ease-out_both]">
            {activeDialogueReaction.line.reaction ? dialogueReactionLabels[activeDialogueReaction.line.reaction] : null}
          </div>
        </div>
      ) : null}

      {openedStoryEvent && openedStoryDialogue ? (
        <CompactStage2DDialoguePanel
          dialogue={openedStoryDialogue}
          eyebrow="Event"
          onPageVisible={handleDialoguePageVisible}
          onComplete={closeStoryEvent}
          actions={openedStoryEvent.choices && !openedStoryChoice ? (
            <div className="flex flex-wrap gap-2">
              {openedStoryEvent.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => {
                    if (choice.dialogueId) {
                      setOpenedStoryChoice(choice);
                      return;
                    }
                    setOpenedStoryEventId(null);
                    setOpenedStoryChoice(null);
                    if (choice.completesEvent) onStoryEventComplete?.(openedStoryEvent.id);
                  }}
                  className={compactDialogueButtonClass}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          ) : undefined}
        />
      ) : null}


      {openedExit ? (
        <div className={compactDialoguePanelClass}>
          <p className={compactDialogueEyebrowClass}>Exit</p>
          <h2 className={compactDialogueTitleClass}>{openedExit.label ?? openedExit.id}</h2>
          <p className={compactDialogueBodyClass}>{openedExit.confirmMessage ?? "Move?"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => confirmExit(openedExit)} className={compactDialogueConfirmButtonClass}>Yes</button>
            <button type="button" onClick={() => setOpenedExitId(null)} className={compactDialogueButtonClass}>No</button>
          </div>
        </div>
      ) : null}

      {openedDialogue ? (
        <CompactStage2DDialoguePanel dialogue={openedDialogue} eyebrow="Talk" onComplete={closeOpenedDialogue} onPageVisible={handleDialoguePageVisible} />
      ) : null}


      {openedSparringNpc && openedSparringDialogue ? (
        <CompactStage2DDialoguePanel
          dialogue={openedSparringDialogue}
          eyebrow="Battle"
          onPageVisible={handleDialoguePageVisible}
          actions={(
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => requestBattle(openedSparringNpc!)} className={compactDialogueConfirmButtonClass}>Battle</button>
              <button type="button" onClick={() => setOpenedSparringNpcId(null)} className={compactDialogueButtonClass}>Not now</button>
            </div>
          )}
        />
      ) : null}

      {openedSparringNpc && !openedSparringDialogue ? (
        <div className={compactDialoguePanelClass}>
          <p className={compactDialogueEyebrowClass}>Battle</p>
          <h2 className={compactDialogueTitleClass}>{openedSparringNpc!.displayName ?? openedSparringNpc!.id}</h2>
          <p className={compactDialogueBodyClass}>Battle?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => requestBattle(openedSparringNpc!)} className={compactDialogueConfirmButtonClass}>Battle</button>
            <button type="button" onClick={() => setOpenedSparringNpcId(null)} className={compactDialogueButtonClass}>Not now</button>
          </div>
        </div>
      ) : null}


      {openedBossGate && openedBossGateDialogue ? (
        <CompactStage2DDialoguePanel
          dialogue={openedBossGateDialogue}
          eyebrow="Confirm"
          onPageVisible={handleDialoguePageVisible}
          actions={(
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => requestBossGateBattle(openedBossGate!)} className={compactDialogueConfirmButtonClass}>Yes</button>
              <button type="button" onClick={() => setOpenedBossGateId(null)} className={compactDialogueButtonClass}>No</button>
            </div>
          )}
        />
      ) : null}

      {openedBossGate && !openedBossGateDialogue ? (
        <div className={compactDialoguePanelClass}>
          <p className={compactDialogueEyebrowClass}>Confirm</p>
          <h2 className={compactDialogueTitleClass}>{openedBossGate!.label}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => requestBossGateBattle(openedBossGate!)} className={compactDialogueConfirmButtonClass}>Yes</button>
            <button type="button" onClick={() => setOpenedBossGateId(null)} className={compactDialogueButtonClass}>No</button>
          </div>
        </div>
      ) : null}

    </section>
  );
};

