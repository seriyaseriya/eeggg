"use client";

import { Html } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { Vector3 } from "three";
import { createStageBattleRequest, type BattleRequest } from "@/features/battle/logic/battleNavigation";
import type {
  StageChestDefinition,
  StageDefinition,
  StageDialogueDefinition,
  StageEnemyDefinition,
  StageExitDefinition,
  StageInspectPointDefinition,
  StageMapDefinition,
  StageNpcDefinition,
  StageStoryEventChoiceDefinition,
  StageStoryEventDefinition,
} from "@/features/stage/logic/stageDefinition";
import { WorldFollowCamera } from "@/features/world/components/WorldFollowCamera";
import { WorldIllustrationObject } from "@/features/world/components/WorldIllustrationObject";
import { WorldWalkingPlayer } from "@/features/world/components/WorldWalkingPlayer";
import type { SavedStageExplorationState } from "@/features/save/types";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";
import type { WorldInteractionTarget } from "@/features/world/logic/worldMovement";

export type StageSakuraRoadReturnState = {
  mapId: string;
  playerPosition: readonly [number, number, number];
};

type StageInteraction =
  | { kind: "exit"; exit: StageExitDefinition; label: string; markerPosition: readonly [number, number, number] }
  | { kind: "npc"; npc: StageNpcDefinition; label: string; markerPosition: readonly [number, number, number] }
  | { kind: "inspect"; point: StageInspectPointDefinition; label: string; markerPosition: readonly [number, number, number] }
  | { kind: "chest"; chest: StageChestDefinition; label: string; markerPosition: readonly [number, number, number] };

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const getStageMapById = (definition: StageDefinition, mapId: string): StageMapDefinition => {
  const map = definition.maps.find((candidate) => candidate.id === mapId);
  if (!map) throw new RangeError(`Unknown stage map id: ${mapId}`);
  return map;
};

const getStageDialogueById = (definition: StageDefinition, dialogueId: string): StageDialogueDefinition => {
  const dialogue = definition.dialogues.find((candidate) => candidate.id === dialogueId);
  if (!dialogue) throw new RangeError(`Unknown stage dialogue id: ${dialogueId}`);
  return dialogue;
};

const getStageDialogueLineText = (line: StageDialogueDefinition["lines"][number]) =>
  typeof line === "string" ? line : line.text;

const getStageStoryEventById = (definition: StageDefinition, eventId: string): StageStoryEventDefinition | null =>
  definition.storyEvents?.find((candidate) => candidate.id === eventId) ?? null;

const createInteractionTargetId = (kind: StageInteraction["kind"], id: string) => `${kind}:${id}`;

const getStageEnemyPositionAtTime = (enemy: StageEnemyDefinition, elapsedSeconds: number): readonly [number, number, number] => {
  if (!enemy.movement || enemy.movement.type === "stationary" || enemy.movement.points.length < 2 || enemy.movement.speed <= 0) {
    return enemy.position;
  }

  const points = enemy.movement.points;
  const segmentLengths = points.slice(0, -1).map((point, index) => Math.hypot(points[index + 1][0] - point[0], points[index + 1][2] - point[2]));
  const pathLength = segmentLengths.reduce((total, length) => total + length, 0);
  if (pathLength <= 0) return enemy.position;

  const loopDistance = pathLength * 2;
  const travelled = (elapsedSeconds * enemy.movement.speed) % loopDistance;
  let distance = travelled <= pathLength ? travelled : loopDistance - travelled;

  for (let index = 0; index < segmentLengths.length; index += 1) {
    const segmentLength = segmentLengths[index];
    if (distance > segmentLength) {
      distance -= segmentLength;
      continue;
    }
    const from = points[index];
    const to = points[index + 1];
    const progress = segmentLength === 0 ? 0 : distance / segmentLength;
    return [
      from[0] + (to[0] - from[0]) * progress,
      from[1] + (to[1] - from[1]) * progress,
      from[2] + (to[2] - from[2]) * progress,
    ];
  }

  return points[points.length - 1];
};

const StageIllustration = ({ illustration }: { illustration: StageMapDefinition["illustrations"][number] }) => {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current || !illustration.animation) return;
    const offset = Math.sin(clock.getElapsedTime() * illustration.animation.speed) * illustration.animation.amplitude;
    groupRef.current.rotation.x = illustration.animation.axis === "x" ? offset : 0;
    groupRef.current.rotation.z = illustration.animation.axis === "z" ? offset : 0;
  });

  if (illustration.texturePath) {
    return (
      <group ref={groupRef} position={illustration.position}>
        <WorldIllustrationObject
          height={illustration.height}
          position={[0, 0, 0]}
          renderOrder={illustration.renderOrder}
          rotationY={illustration.rotationY}
          texturePath={illustration.texturePath}
          width={illustration.width}
        />
      </group>
    );
  }

  return (
    <group ref={groupRef} position={illustration.position}>
      <mesh renderOrder={illustration.renderOrder ?? 0} rotation={[0, illustration.rotationY ?? 0, 0]}>
        <planeGeometry args={[illustration.width, illustration.height]} />
        <meshBasicMaterial color={illustration.color ?? "#f7c8d8"} depthWrite={false} opacity={illustration.opacity ?? 1} transparent />
      </mesh>
    </group>
  );
};

const StageNpcObject = ({ npc }: { npc: StageNpcDefinition }) => (
  <group position={[npc.position.x, 0, npc.position.z]}>
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.46, 24]} />
      <meshBasicMaterial color="#3b2414" opacity={0.18} transparent />
    </mesh>
    <mesh position={[0, 0.62, 0]} renderOrder={1}>
      <planeGeometry args={[0.9, 1.2]} />
      <meshBasicMaterial color={npc.color ?? "#fff1c2"} transparent />
    </mesh>
    <Html center distanceFactor={9} position={[0, 1.45, 0]} transform={false}>
      <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
        {npc.displayName}
      </div>
    </Html>
  </group>
);

const StageEnemyObject = ({ enemy }: { enemy: StageEnemyDefinition }) => {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.set(...getStageEnemyPositionAtTime(enemy, clock.getElapsedTime()));
  });

  return (
    <group ref={groupRef} position={enemy.position}>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[enemy.radius, 28]} />
        <meshBasicMaterial color="#7a2e2a" opacity={0.18} transparent />
      </mesh>
      <mesh position={[0, 0.55, 0]} renderOrder={1}>
        <planeGeometry args={[0.82, 1.1]} />
        <meshBasicMaterial color={enemy.color ?? "#ffd08a"} transparent />
      </mesh>
      <Html center distanceFactor={9} position={[0, 1.45, 0]} transform={false}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#7a2e2a] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(122,46,42,0.35)]">
          {enemy.displayName}
        </div>
      </Html>
    </group>
  );
};

const StageChestObject = ({ chest, isOpened }: { chest: StageChestDefinition; isOpened: boolean }) => (
  <group position={[chest.position.x, 0, chest.position.z]}>
    <mesh position={[0, 0.35, 0]} renderOrder={1}>
      <boxGeometry args={[0.8, 0.7, 0.55]} />
      <meshStandardMaterial color={isOpened ? "#8e7355" : "#b66d3f"} roughness={0.78} />
    </mesh>
    <Html center distanceFactor={10} position={[0, 1.05, 0]} transform={false}>
      <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
        {isOpened ? "開いた宝箱" : chest.label}
      </div>
    </Html>
  </group>
);

const StageEnvironment = ({
  completedStoryFlagIds,
  defeatedEnemySymbolIds,
  map,
  openedChestIds,
}: {
  completedStoryFlagIds: readonly string[];
  defeatedEnemySymbolIds: readonly string[];
  map: StageMapDefinition;
  openedChestIds: readonly string[];
}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[map.ground.size[0], map.ground.size[1]]} />
      <meshStandardMaterial color={map.ground.color} roughness={map.ground.roughness ?? 0.9} />
    </mesh>

    {map.roads.map((road) => (
      <mesh key={road.id} position={road.position} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[road.width, road.length]} />
        <meshStandardMaterial color={road.color} roughness={road.roughness ?? 0.95} />
      </mesh>
    ))}

    {map.illustrations
      .filter((illustration) =>
        (!illustration.requiredStoryFlagId || completedStoryFlagIds.includes(illustration.requiredStoryFlagId)) &&
        (!illustration.hiddenWhenStoryFlagId || !completedStoryFlagIds.includes(illustration.hiddenWhenStoryFlagId)),
      )
      .map((illustration) => <StageIllustration key={illustration.id} illustration={illustration} />)}
    {map.npcs.map((npc) => <StageNpcObject key={npc.id} npc={npc} />)}
    {map.enemies.filter((enemy) => !defeatedEnemySymbolIds.includes(enemy.id)).map((enemy) => <StageEnemyObject key={enemy.id} enemy={enemy} />)}
    {map.chests.map((chest) => <StageChestObject key={chest.id} chest={chest} isOpened={openedChestIds.includes(chest.id)} />)}

    {map.exits.map((exit) => (
      <Html key={exit.id} center distanceFactor={10} position={exit.markerPosition} transform={false}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
          {exit.label}
        </div>
      </Html>
    ))}

    {map.inspectPoints.map((point) => (
      <Html key={point.id} center distanceFactor={10} position={point.markerPosition} transform={false}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
          {point.label}
        </div>
      </Html>
    ))}

    {map.colliders.map((collider) => (
      <mesh key={collider.id} position={[(collider.minX + collider.maxX) / 2, 0.025, (collider.minZ + collider.maxZ) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[collider.maxX - collider.minX, collider.maxZ - collider.minZ]} />
        <meshBasicMaterial color="#ffffff" opacity={0} transparent />
      </mesh>
    ))}
  </group>
);

const StageEnemyContactWatcher = ({
  enemies,
  ignoredEnemySymbolId,
  isLocked,
  onContact,
  onIgnoredEnemyLeft,
  playerPositionRef,
  playerRadius,
}: {
  enemies: readonly StageEnemyDefinition[];
  ignoredEnemySymbolId: string | null;
  isLocked: boolean;
  onContact: (enemyId: string) => void;
  onIgnoredEnemyLeft: () => void;
  playerPositionRef: MutableRefObject<Vector3>;
  playerRadius: number;
}) => {
  const activeContactIdRef = useRef<string | null>(null);

  useFrame(({ clock }) => {
    if (isLocked) return;
    const currentPosition = playerPositionRef.current;
    const touchedEnemy =
      enemies.find((enemy) => {
        const enemyPosition = getStageEnemyPositionAtTime(enemy, clock.getElapsedTime());
        const distance = Math.hypot(currentPosition.x - enemyPosition[0], currentPosition.z - enemyPosition[2]);
        return distance <= playerRadius + enemy.radius;
      }) ?? null;

    if (ignoredEnemySymbolId) {
      if (touchedEnemy?.id !== ignoredEnemySymbolId) onIgnoredEnemyLeft();
      activeContactIdRef.current = touchedEnemy?.id ?? null;
      return;
    }

    if (!touchedEnemy) {
      activeContactIdRef.current = null;
      return;
    }
    if (activeContactIdRef.current === touchedEnemy.id) return;
    activeContactIdRef.current = touchedEnemy.id;
    onContact(touchedEnemy.id);
  });

  return null;
};

const createStageInteractions = (map: StageMapDefinition): readonly StageInteraction[] => [
  ...map.exits.map((exit): StageInteraction => ({ kind: "exit", exit, label: exit.label, markerPosition: exit.markerPosition })),
  ...map.npcs.map((npc): StageInteraction => ({ kind: "npc", npc, label: npc.displayName, markerPosition: npc.markerPosition })),
  ...map.inspectPoints.map((point): StageInteraction => ({ kind: "inspect", point, label: point.label, markerPosition: point.markerPosition })),
  ...map.chests.map((chest): StageInteraction => ({ kind: "chest", chest, label: chest.label, markerPosition: chest.markerPosition })),
];

const createWorldInteractionTargets = (interactions: readonly StageInteraction[]): readonly WorldInteractionTarget[] =>
  interactions.map((interaction) => {
    if (interaction.kind === "exit") return { id: createInteractionTargetId("exit", interaction.exit.id), position: interaction.exit.position, interactionRadius: interaction.exit.interactionRadius };
    if (interaction.kind === "npc") return { id: createInteractionTargetId("npc", interaction.npc.id), position: interaction.npc.position, interactionRadius: interaction.npc.interactionRadius };
    if (interaction.kind === "chest") return { id: createInteractionTargetId("chest", interaction.chest.id), position: interaction.chest.position, interactionRadius: interaction.chest.interactionRadius };
    return { id: createInteractionTargetId("inspect", interaction.point.id), position: interaction.point.position, interactionRadius: interaction.point.interactionRadius };
  });

export const StageScene = ({
  defeatedEnemySymbolIds: initialDefeatedEnemySymbolIds = [],
  defeatedBossGateIds: initialDefeatedBossGateIds = [],
  definition,
  ignoredEnemySymbolId: initialIgnoredEnemySymbolId,
  initialMapId,
  initialPlayerPosition,
  isInteractionLocked = false,
  onBattleRequest,
  onExplorationSnapshotChange,
  onNavigateWorld,
  onReturnToSakuraRoad,
  onStoryEventComplete,
  openedChestIds: initialOpenedChestIds = [],
  sparringVictoryIds: initialSparringVictoryIds = [],
  completedStoryFlagIds = [],
  completedStoryEventIds = [],
  storyObjective,
  storyProgress,
}: {
  defeatedBossGateIds?: readonly string[];
  defeatedEnemySymbolIds?: readonly string[];
  definition: StageDefinition;
  ignoredEnemySymbolId?: string;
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
}) => {
  const [currentMapId, setCurrentMapId] = useState(initialMapId ?? definition.initialMapId);
  const currentMap = useMemo(() => getStageMapById(definition, currentMapId), [currentMapId, definition]);
  const interactions = useMemo(() => createStageInteractions(currentMap), [currentMap]);
  const interactionTargets = useMemo(() => createWorldInteractionTargets(interactions), [interactions]);
  const initialReturnMapId = initialMapId ?? definition.initialMapId;
  const currentPlayerSpawn = initialPlayerPosition && currentMap.id === initialReturnMapId ? initialPlayerPosition : currentMap.playerSpawn;
  const playerPositionRef = useRef(new Vector3(...currentPlayerSpawn));
  const previousMapIdRef = useRef(currentMap.id);
  const [nearestInteractionId, setNearestInteractionId] = useState<string | null>(null);
  const [openedExitId, setOpenedExitId] = useState<string | null>(null);
  const [openedDialogueId, setOpenedDialogueId] = useState<string | null>(null);
  const [openedEnemyId, setOpenedEnemyId] = useState<string | null>(null);
  const [openedSparringNpcId, setOpenedSparringNpcId] = useState<string | null>(null);
  const [openedBossGateId, setOpenedBossGateId] = useState<string | null>(null);
  const [openedStoryEventId, setOpenedStoryEventId] = useState<string | null>(
    () =>
      definition.storyEvents?.find(
        (event) =>
          event.autoStartMapId === (initialMapId ?? definition.initialMapId) &&
          event.requiredProgress === storyProgress &&
          !completedStoryEventIds.includes(event.id),
      )?.id ?? null,
  );
  const [openedStoryChoice, setOpenedStoryChoice] = useState<StageStoryEventChoiceDefinition | null>(null);
  const [pendingBattleRequestId, setPendingBattleRequestId] = useState<string | null>(null);
  const [ignoredEnemySymbolId, setIgnoredEnemySymbolId] = useState<string | null>(initialIgnoredEnemySymbolId ?? null);
  const [defeatedBossGateIds] = useState<string[]>([...initialDefeatedBossGateIds]);
  const [defeatedEnemySymbolIds] = useState<string[]>([...initialDefeatedEnemySymbolIds]);
  const [openedChestIds, setOpenedChestIds] = useState<string[]>([...initialOpenedChestIds]);
  const [sparringVictoryIds] = useState<string[]>([...initialSparringVictoryIds]);
  const nearestInteraction = interactions.find((interaction) => {
    if (interaction.kind === "exit") return createInteractionTargetId("exit", interaction.exit.id) === nearestInteractionId;
    if (interaction.kind === "npc") return createInteractionTargetId("npc", interaction.npc.id) === nearestInteractionId;
    if (interaction.kind === "chest") return createInteractionTargetId("chest", interaction.chest.id) === nearestInteractionId;
    return createInteractionTargetId("inspect", interaction.point.id) === nearestInteractionId;
  }) ?? null;
  const openedExit = currentMap.exits.find((exit) => exit.id === openedExitId) ?? null;
  const openedEnemy = currentMap.enemies.find((enemy) => enemy.id === openedEnemyId) ?? null;
  const openedSparringNpc = currentMap.npcs.find((npc) => npc.id === openedSparringNpcId) ?? null;
  const openedSparringDialogue = openedSparringNpc
    ? getStageDialogueById(definition, openedSparringNpc.preBattleDialogueId ?? openedSparringNpc.dialogueId)
    : null;
  const openedBossGate = currentMap.inspectPoints.find((point) => point.id === openedBossGateId) ?? null;
  const openedBossGateDialogue = openedBossGate
    ? getStageDialogueById(
        definition,
        openedBossGate.postStoryDialogueId &&
          openedBossGate.postStoryRequiredFlagId &&
          completedStoryFlagIds.includes(openedBossGate.postStoryRequiredFlagId)
          ? openedBossGate.postStoryDialogueId
          : openedBossGate.dialogueId,
      )
    : null;
  const openedDialogue = openedDialogueId ? getStageDialogueById(definition, openedDialogueId) : null;
  const openedStoryEvent = openedStoryEventId ? getStageStoryEventById(definition, openedStoryEventId) : null;
  const openedStoryDialogue = openedStoryEvent
    ? getStageDialogueById(definition, openedStoryChoice?.dialogueId ?? openedStoryEvent.dialogueId)
    : null;
  const activeEnemies = currentMap.enemies.filter((enemy) => !defeatedEnemySymbolIds.includes(enemy.id));
  const isPlayerLocked = isInteractionLocked || openedExit !== null || openedDialogue !== null || openedEnemy !== null || openedSparringNpc !== null || openedBossGate !== null || openedStoryEvent !== null || pendingBattleRequestId !== null;
  const hasNpcVictory = (npc: StageNpcDefinition) =>
    sparringVictoryIds.includes(npc.id) || (npc.storyVictoryFlagId ? completedStoryFlagIds.includes(npc.storyVictoryFlagId) : false);
  const hasInspectPointVictory = (point: StageInspectPointDefinition) =>
    defeatedBossGateIds.includes(point.id) || (point.storyVictoryFlagId ? completedStoryFlagIds.includes(point.storyVictoryFlagId) : false);
  const isNpcBattleAvailable = (npc: StageNpcDefinition) =>
    Boolean(npc.battleEncounterId) &&
    !hasNpcVictory(npc) &&
    (!npc.battleRequiredProgress || npc.battleRequiredProgress === storyProgress);
  const getInteractionPrompt = (interaction: StageInteraction) => {
    if (interaction.kind === "npc") return isNpcBattleAvailable(interaction.npc) ? "E 勝負" : "E 話す";
    return "E 調べる";
  };

  const canStartStoryEvent = (event: StageStoryEventDefinition | null): event is StageStoryEventDefinition =>
    event !== null &&
    event.requiredProgress === storyProgress &&
    !completedStoryEventIds.includes(event.id) &&
    (!event.requiredFlagIds || event.requiredFlagIds.every((flagId) => completedStoryFlagIds.includes(flagId)));

  const getStoryTriggerEventIds = (storyTrigger: NonNullable<StageNpcDefinition["storyTrigger"]>) =>
    storyTrigger.eventIds ?? (storyTrigger.eventId ? [storyTrigger.eventId] : []);

  const getAutoStartStoryEventId = (mapId: string) =>
    definition.storyEvents?.find((event) => event.autoStartMapId === mapId && canStartStoryEvent(event))?.id ?? null;

  const startStoryEvent = (eventId: string) => {
    const storyEvent = getStageStoryEventById(definition, eventId);
    if (!canStartStoryEvent(storyEvent)) return false;
    setOpenedStoryEventId(storyEvent.id);
    setOpenedStoryChoice(null);
    return true;
  };

  const startStoryTrigger = (storyTrigger: NonNullable<StageNpcDefinition["storyTrigger"]>) =>
    getStoryTriggerEventIds(storyTrigger).some((eventId) => startStoryEvent(eventId));

  const closeStoryEvent = () => {
    const eventId = openedStoryEvent?.id ?? null;
    const shouldComplete = openedStoryEvent ? !openedStoryEvent.choices || openedStoryChoice?.completesEvent === true : false;
    setOpenedStoryEventId(null);
    setOpenedStoryChoice(null);
    if (eventId && shouldComplete) onStoryEventComplete?.(eventId);
  };

  useEffect(() => {
    if (previousMapIdRef.current === currentMap.id) return;
    previousMapIdRef.current = currentMap.id;
    playerPositionRef.current.set(...currentMap.playerSpawn);
    setOpenedExitId(null);
    setOpenedDialogueId(null);
    setOpenedEnemyId(null);
    setOpenedSparringNpcId(null);
    setOpenedBossGateId(null);
    setIgnoredEnemySymbolId(null);
    setPendingBattleRequestId(null);
  }, [currentMap]);

  useEffect(() => {
    if (!onExplorationSnapshotChange) return undefined;

    const emitSnapshot = () => {
      const position = playerPositionRef.current;
      onExplorationSnapshotChange({
        stageId: definition.id,
        currentMapId: currentMap.id,
        playerPosition: [position.x, position.y, position.z],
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
    currentMap.id,
    defeatedBossGateIds,
    defeatedEnemySymbolIds,
    definition.id,
    onExplorationSnapshotChange,
    openedChestIds,
    sparringVictoryIds,
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.key !== "Escape" || isKeyboardInputTarget(event.target)) return;
      if (!openedExit && !openedDialogue && !openedEnemy && !openedSparringNpc && !openedBossGate && !openedStoryEvent) return;
      event.preventDefault();
      if (openedEnemy) setIgnoredEnemySymbolId(openedEnemy.id);
      setOpenedExitId(null);
      setOpenedDialogueId(null);
      setOpenedEnemyId(null);
      setOpenedSparringNpcId(null);
      setOpenedBossGateId(null);
      setOpenedStoryEventId(null);
      setOpenedStoryChoice(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openedBossGate, openedDialogue, openedEnemy, openedExit, openedSparringNpc, openedStoryEvent]);

  const handleInteract = (targetId: string) => {
    const interaction = interactions.find((candidate) => {
      if (candidate.kind === "exit") return createInteractionTargetId("exit", candidate.exit.id) === targetId;
      if (candidate.kind === "npc") return createInteractionTargetId("npc", candidate.npc.id) === targetId;
      if (candidate.kind === "chest") return createInteractionTargetId("chest", candidate.chest.id) === targetId;
      return createInteractionTargetId("inspect", candidate.point.id) === targetId;
    });
    if (!interaction) return;
    if (interaction.kind === "exit") {
      if (
        interaction.exit.requiredStoryFlagId &&
        !completedStoryFlagIds.includes(interaction.exit.requiredStoryFlagId)
      ) {
        if (interaction.exit.lockedDialogueId) setOpenedDialogueId(interaction.exit.lockedDialogueId);
        return;
      }
      setOpenedExitId(interaction.exit.id);
      return;
    }
    if (interaction.kind === "npc") {
      if (interaction.npc.storyTrigger && startStoryTrigger(interaction.npc.storyTrigger)) return;
      const isVictorious = hasNpcVictory(interaction.npc);
      if (isNpcBattleAvailable(interaction.npc)) {
        setOpenedSparringNpcId(interaction.npc.id);
        return;
      }
      setOpenedDialogueId(
        interaction.npc.postVictoryDialogueId && isVictorious
          ? interaction.npc.postVictoryDialogueId
          : interaction.npc.postStoryDialogueId &&
              interaction.npc.postStoryRequiredFlagId &&
              completedStoryFlagIds.includes(interaction.npc.postStoryRequiredFlagId)
            ? interaction.npc.postStoryDialogueId
          : interaction.npc.dialogueId,
      );
      return;
    }
    if (interaction.kind === "chest") {
      const dialogueId = openedChestIds.includes(interaction.chest.id) ? interaction.chest.openedDialogueId : interaction.chest.dialogueId;
      if (!openedChestIds.includes(interaction.chest.id)) setOpenedChestIds((current) => [...current, interaction.chest.id]);
      setOpenedDialogueId(dialogueId);
      return;
    }
    if (interaction.point.storyTrigger && startStoryTrigger(interaction.point.storyTrigger)) return;
    if (interaction.point.battleEncounterId) {
      const isVictorious = hasInspectPointVictory(interaction.point);
      setOpenedDialogueId(
        interaction.point.postVictoryDialogueId && isVictorious
          ? interaction.point.postVictoryDialogueId
          : interaction.point.postStoryDialogueId &&
              interaction.point.postStoryRequiredFlagId &&
              completedStoryFlagIds.includes(interaction.point.postStoryRequiredFlagId)
            ? interaction.point.postStoryDialogueId
          : null,
      );
      if (isVictorious) return;
      if (interaction.point.postStoryRequiredFlagId && !completedStoryFlagIds.includes(interaction.point.postStoryRequiredFlagId)) return;
      setOpenedBossGateId(interaction.point.id);
      return;
    }
    if (interaction.point.dialogueIds && interaction.point.dialogueIds.length > 0) {
      const index = Math.floor(Math.random() * interaction.point.dialogueIds.length);
      setOpenedDialogueId(interaction.point.dialogueIds[index]);
      return;
    }
    setOpenedDialogueId(
      interaction.point.postStoryDialogueId &&
        interaction.point.postStoryRequiredFlagId &&
        completedStoryFlagIds.includes(interaction.point.postStoryRequiredFlagId)
        ? interaction.point.postStoryDialogueId
        : interaction.point.dialogueId,
    );
  };

  const handleConfirmExit = (exit: StageExitDefinition) => {
    if (exit.requiredStoryFlagId && !completedStoryFlagIds.includes(exit.requiredStoryFlagId)) {
      setOpenedExitId(null);
      if (exit.lockedDialogueId) setOpenedDialogueId(exit.lockedDialogueId);
      return;
    }
    switch (exit.destination.type) {
      case "world":
        onNavigateWorld(exit.destination.destinationId);
        return;
      case "sakura-road":
        onReturnToSakuraRoad({ mapId: exit.destination.mapId, playerPosition: exit.destination.playerPosition });
        return;
      case "stage-map":
        getStageMapById(definition, exit.destination.mapId);
        setNearestInteractionId(null);
        setOpenedExitId(null);
        setOpenedDialogueId(null);
        setOpenedStoryChoice(null);
        setOpenedStoryEventId(getAutoStartStoryEventId(exit.destination.mapId));
        setCurrentMapId(exit.destination.mapId);
        return;
    }
  };

  const requestBattle = (target: { battleSource: "enemy-symbol" | "sparring" | "boss-gate"; encounterId: string; id: string; bossGateId?: string; stageClearDefinitionId?: string }) => {
    if (!onBattleRequest || pendingBattleRequestId) return;
    setPendingBattleRequestId(target.id);
    onBattleRequest(createStageBattleRequest({
      battleSource: target.battleSource,
      bossGateId: target.bossGateId,
      defeatedBossGateIds,
      defeatedEnemySymbolIds,
      encounterId: target.encounterId,
      enemySymbolId: target.id,
      mapId: currentMap.id,
      openedChestIds,
      playerPosition: [playerPositionRef.current.x, playerPositionRef.current.y, playerPositionRef.current.z],
      sparringVictoryIds,
      stageClearDefinitionId: target.stageClearDefinitionId,
      stageId: definition.id,
    }));
  };

  return (
    <section className="relative h-full w-full overflow-hidden bg-[#f3bfd1]">
      <Canvas camera={{ position: [...currentMap.camera.position], fov: currentMap.camera.fov, near: currentMap.camera.near, far: currentMap.camera.far }} className="h-full w-full" shadows aria-label={`${currentMap.displayName} 3D探索エリア`}>
        <color attach="background" args={[currentMap.sky.color]} />
        <fog attach="fog" args={[currentMap.sky.color, currentMap.sky.fogNear, currentMap.sky.fogFar]} />
        <ambientLight intensity={currentMap.lighting.ambientIntensity} />
        <directionalLight castShadow intensity={currentMap.lighting.directionalIntensity} position={[...currentMap.lighting.directionalPosition]} shadow-mapSize-height={1024} shadow-mapSize-width={1024} />
        <Suspense fallback={null}>
          <StageEnvironment completedStoryFlagIds={completedStoryFlagIds} defeatedEnemySymbolIds={defeatedEnemySymbolIds} map={currentMap} openedChestIds={openedChestIds} />
          <WorldWalkingPlayer key={currentMap.id} colliders={currentMap.colliders} initialPosition={currentPlayerSpawn} interactionTargets={interactionTargets} isInteractionLocked={isPlayerLocked} onInteract={handleInteract} onNearestTargetChange={setNearestInteractionId} outerRadius={currentMap.outerRadius} playerPositionRef={playerPositionRef} playerRadius={currentMap.playerRadius} />
          <StageEnemyContactWatcher enemies={activeEnemies} ignoredEnemySymbolId={ignoredEnemySymbolId} isLocked={isPlayerLocked} onContact={setOpenedEnemyId} onIgnoredEnemyLeft={() => setIgnoredEnemySymbolId(null)} playerPositionRef={playerPositionRef} playerRadius={currentMap.playerRadius} />
          <WorldFollowCamera height={currentMap.camera.followHeight} playerPositionRef={playerPositionRef} trailingZ={currentMap.camera.trailingZ} />
          {nearestInteraction ? (
            <Html center distanceFactor={8} position={nearestInteraction.markerPosition} transform={false}>
              <div className="pointer-events-none translate-y-[-48px] whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-4 py-2 text-sm font-black text-[#3b2414] shadow-[0_4px_0_rgba(107,68,36,0.35)]">{getInteractionPrompt(nearestInteraction)}</div>
            </Html>
          ) : null}
        </Suspense>
      </Canvas>

      {storyObjective ? (
        <div className="absolute left-4 top-4 max-w-[min(26rem,calc(100%-2rem))] rounded-[20px] border-[3px] border-[#6b4424] bg-[#fff4d4]/95 px-5 py-3 text-[#3b2414] shadow-[0_5px_0_rgba(107,68,36,0.35)]">
          <p className="text-xs font-black tracking-[0.16em] text-[#90602d]">目的</p>
          <p className="mt-1 text-sm font-black leading-6">{storyObjective}</p>
        </div>
      ) : null}

      {openedStoryEvent && openedStoryDialogue ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">イベント</p>
          <h2 className="mt-1 text-2xl font-black">{openedStoryDialogue.speakerName}</h2>
          <div className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black leading-7">
            {openedStoryDialogue.lines.map((line, index) => <p key={`${openedStoryDialogue.id}-${index}`}>{getStageDialogueLineText(line)}</p>)}
          </div>
          {openedStoryEvent.choices && !openedStoryChoice ? (
            <div className="mt-4 flex flex-wrap gap-3">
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
                  className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
                >
                  {choice.label}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" onClick={closeStoryEvent} className="mt-4 min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">閉じる</button>
          )}
        </div>
      ) : null}

      {openedExit ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">出口</p>
          <h2 className="mt-1 text-2xl font-black">{openedExit.label}</h2>
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">{openedExit.confirmMessage}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => handleConfirmExit(openedExit)} className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]">はい</button>
            <button type="button" onClick={() => setOpenedExitId(null)} className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">いいえ</button>
          </div>
        </div>
      ) : null}

      {openedDialogue ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">会話</p>
          <h2 className="mt-1 text-2xl font-black">{openedDialogue.speakerName}</h2>
          <div className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black leading-7">{openedDialogue.lines.map((line, index) => <p key={`${openedDialogue.id}-${index}`}>{getStageDialogueLineText(line)}</p>)}</div>
          <button type="button" onClick={() => setOpenedDialogueId(null)} className="mt-4 min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">閉じる</button>
        </div>
      ) : null}

      {openedEnemy ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">エンカウント</p>
          <h2 className="mt-1 text-2xl font-black">{openedEnemy.displayName}があらわれた！</h2>
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">戦いますか？</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => requestBattle({ battleSource: "enemy-symbol", encounterId: openedEnemy.encounterId, id: openedEnemy.id })} className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]">戦う</button>
            <button type="button" onClick={() => { setIgnoredEnemySymbolId(openedEnemy.id); setOpenedEnemyId(null); }} className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">戦わない</button>
          </div>
        </div>
      ) : null}

      {openedSparringNpc ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">手合わせ</p>
          <h2 className="mt-1 text-2xl font-black">{openedSparringNpc.displayName}</h2>
          {openedSparringDialogue ? (
            <div className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black leading-7">
              {openedSparringDialogue.lines.map((line, index) => <p key={`${openedSparringDialogue.id}-${index}`}>{getStageDialogueLineText(line)}</p>)}
            </div>
          ) : null}
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">勝負しますか？</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => openedSparringNpc.battleEncounterId ? requestBattle({ battleSource: "sparring", encounterId: openedSparringNpc.battleEncounterId, id: openedSparringNpc.id }) : undefined} className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]">勝負する</button>
            <button type="button" onClick={() => setOpenedSparringNpcId(null)} className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">今はやめておく</button>
          </div>
        </div>
      ) : null}

      {openedBossGate ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">確認</p>
          <h2 className="mt-1 text-2xl font-black">{openedBossGate.label}</h2>
          {openedBossGateDialogue ? (
            <div className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black leading-7">
              {openedBossGateDialogue.lines.map((line, index) => <p key={`${openedBossGateDialogue.id}-${index}`}>{getStageDialogueLineText(line)}</p>)}
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                openedBossGate.battleEncounterId
                  ? requestBattle({
                      battleSource: "boss-gate",
                      bossGateId: openedBossGate.id,
                      encounterId: openedBossGate.battleEncounterId,
                      id: openedBossGate.id,
                      stageClearDefinitionId: openedBossGate.stageClearDefinitionId,
                    })
                  : undefined
              }
              className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
            >
              はい
            </button>
            <button type="button" onClick={() => setOpenedBossGateId(null)} className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]">
              いいえ
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
};
