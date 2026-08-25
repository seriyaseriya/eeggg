"use client";

import { Html, useTexture } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RepeatWrapping, SRGBColorSpace, Vector3 } from "three";
import { DungeonEnemySymbol, type DungeonEnemySymbolRuntime } from "@/features/dungeon/components/DungeonEnemySymbol";
import { getDungeonEncounterDefinition, resolveDungeonEncounterEnemies } from "@/features/dungeon/data/dungeonEncounters";
import type {
  DungeonChestDefinition,
  DungeonDefinition,
  DungeonEnemySymbolDefinition,
  DungeonExitDefinition,
  DungeonMapDefinition,
  DungeonNpcDefinition,
} from "@/features/dungeon/logic/dungeonDefinition";
import { createDungeonBattleRequest, type BattleRequest } from "@/features/battle/logic/battleNavigation";
import type { RecipeId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import { WorldIllustrationObject } from "@/features/world/components/WorldIllustrationObject";
import { WorldFollowCamera } from "@/features/world/components/WorldFollowCamera";
import { WorldWalkingPlayer } from "@/features/world/components/WorldWalkingPlayer";
import { clampWorldPointToMovementBounds } from "@/features/world/logic/worldMovement";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const getDungeonMapById = (definition: DungeonDefinition, mapId: string): DungeonMapDefinition => {
  const map = definition.maps.find((candidate) => candidate.id === mapId);
  if (!map) throw new RangeError(`Unknown dungeon map id: ${mapId}`);
  return map;
};

const TexturedDungeonGround = ({ map, texturePath }: { map: DungeonMapDefinition; texturePath: string }) => {
  const sourceTexture = useTexture(texturePath);
  const texture = useMemo(() => {
    const repeat = map.ground.textureRepeat ?? [1, 1];
    const clonedTexture = sourceTexture.clone();
    clonedTexture.colorSpace = SRGBColorSpace;
    clonedTexture.wrapS = RepeatWrapping;
    clonedTexture.wrapT = RepeatWrapping;
    clonedTexture.repeat.set(repeat[0], repeat[1]);
    clonedTexture.needsUpdate = true;
    return clonedTexture;
  }, [map.ground.textureRepeat, sourceTexture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[map.ground.size[0], map.ground.size[1]]} />
      <meshStandardMaterial color="#ffffff" map={texture} roughness={map.ground.roughness ?? 0.9} />
    </mesh>
  );
};

const DungeonGround = ({ map }: { map: DungeonMapDefinition }) => {
  if (map.ground.texturePath) return <TexturedDungeonGround map={map} texturePath={map.ground.texturePath} />;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[map.ground.size[0], map.ground.size[1]]} />
      <meshStandardMaterial color={map.ground.color} roughness={map.ground.roughness ?? 0.9} />
    </mesh>
  );
};

const DungeonNpcObject = ({ npc }: { npc: DungeonNpcDefinition }) => {
  const portrait = resolveFoodPortrait(npc.foodId, npc.displayName);
  const texture = useTexture(portrait.portraitSrc);
  const width = npc.width ?? 1.9;
  const height = npc.height ?? 2.45;

  return (
    <group position={[npc.position.x, 0, npc.position.z]}>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.58, 24]} />
        <meshBasicMaterial color="#2b1b10" opacity={0.18} transparent />
      </mesh>
      <mesh position={[0, height / 2, 0]} renderOrder={4}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial alphaTest={0.08} map={texture} transparent />
      </mesh>
      <Html center distanceFactor={10} position={[0, height + 0.22, 0]} transform={false}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
          {npc.displayName}
        </div>
      </Html>
    </group>
  );
};

const DungeonChestObject = ({ chest, isOpened }: { chest: DungeonChestDefinition; isOpened: boolean }) => (
  <group position={[chest.position.x, 0, chest.position.z]}>
    <mesh position={[0, 0.35, 0]} renderOrder={3}>
      <boxGeometry args={[0.82, 0.72, 0.58]} />
      <meshStandardMaterial color={isOpened ? "#8e7355" : "#b66d3f"} roughness={0.78} />
    </mesh>
    <Html center distanceFactor={10} position={chest.markerPosition} transform={false}>
      <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
        {isOpened ? "開いた宝箱" : chest.label}
      </div>
    </Html>
  </group>
);

const DungeonEnvironment = ({
  defeatedEnemySymbolIds,
  enemySymbolRenderData,
  isInteractionLocked,
  map,
  onEnemySymbolRuntimeChange,
  openedChestIds,
  playerPositionRef,
}: {
  defeatedEnemySymbolIds: readonly string[];
  enemySymbolRenderData: readonly DungeonEnemySymbolRenderData[];
  isInteractionLocked: boolean;
  map: DungeonMapDefinition;
  onEnemySymbolRuntimeChange: (symbolId: string, runtime: DungeonEnemySymbolRuntime) => void;
  openedChestIds: readonly string[];
  playerPositionRef: MutableRefObject<Vector3>;
}) => (
  <group>
    <DungeonGround map={map} />

    {map.roads.map((road) => (
      <mesh key={road.id} position={road.position} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[road.width, road.length]} />
        <meshStandardMaterial color={road.color} roughness={road.roughness ?? 0.95} />
      </mesh>
    ))}

    {map.illustrations.map((illustration) => (
      <WorldIllustrationObject
        key={illustration.id}
        height={illustration.height}
        position={illustration.position}
        renderOrder={illustration.renderOrder}
        rotationY={illustration.rotationY}
        texturePath={illustration.texturePath}
        width={illustration.width}
      />
    ))}

    {map.npcs.map((npc) => <DungeonNpcObject key={npc.id} npc={npc} />)}
    {map.chests.map((chest) => <DungeonChestObject key={chest.id} chest={chest} isOpened={openedChestIds.includes(chest.id)} />)}

    {map.exits.map((exit) => (
      <Html key={exit.id} center distanceFactor={10} position={exit.markerPosition} transform={false}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
          {exit.label}
        </div>
      </Html>
    ))}

    {enemySymbolRenderData.filter(({ symbol }) => !defeatedEnemySymbolIds.includes(symbol.id)).map(({ encounterRandomRolls, firstFoodId, initialPosition, symbol }) => (
        <DungeonEnemySymbol
          key={symbol.id}
          encounterRandomRolls={encounterRandomRolls}
          firstFoodId={firstFoodId}
          initialPosition={initialPosition}
          isInteractionLocked={isInteractionLocked}
          movementBounds={map.movementBounds}
          onRuntimeChange={onEnemySymbolRuntimeChange}
          playerPositionRef={playerPositionRef}
          symbol={symbol}
        />
    ))}

    {map.colliders.map((collider) => (
      <mesh
        key={collider.id}
        position={[(collider.minX + collider.maxX) / 2, 0.025, (collider.minZ + collider.maxZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[collider.maxX - collider.minX, collider.maxZ - collider.minZ]} />
        <meshBasicMaterial color="#ffffff" opacity={0} transparent />
      </mesh>
    ))}
  </group>
);

type DungeonInteraction =
  | (DungeonExitDefinition & { kind: "exit"; exit: DungeonExitDefinition })
  | (DungeonNpcDefinition & { kind: "npc"; npc: DungeonNpcDefinition; label: string })
  | (DungeonChestDefinition & { kind: "chest"; chest: DungeonChestDefinition });

const createDungeonInteractions = (map: DungeonMapDefinition): DungeonInteraction[] => [
  ...map.exits.map((exit) => ({ ...exit, kind: "exit" as const, exit })),
  ...map.npcs.map((npc) => ({ ...npc, kind: "npc" as const, npc, label: npc.displayName })),
  ...map.chests.map((chest) => ({ ...chest, kind: "chest" as const, chest })),
];

type DungeonEnemySymbolRenderData = {
  encounterRandomRolls: readonly [number, number];
  firstFoodId: DungeonEnemySymbolRuntime["firstFoodId"];
  initialPosition: { x: number; z: number };
  symbol: DungeonEnemySymbolDefinition;
};

const createEnemySymbolRenderData = (map: DungeonMapDefinition): DungeonEnemySymbolRenderData[] =>
  map.enemySymbols.map((symbol) => {
    const encounter = getDungeonEncounterDefinition(symbol.encounterId);
    const encounterRandomRolls = [Math.random(), Math.random()] as const;
    const enemies = resolveDungeonEncounterEnemies(encounter, encounterRandomRolls);
    const initialPosition = clampWorldPointToMovementBounds(
      { x: symbol.position[0], z: symbol.position[2] },
      map.movementBounds,
      symbol.radius,
    );
    return {
      encounterRandomRolls,
      firstFoodId: enemies[0].foodId,
      initialPosition,
      symbol,
    };
  });

const DungeonEnemyContactWatcher = ({
  enemySymbols,
  enemySymbolRuntimesRef,
  ignoredEnemySymbolId,
  isLocked,
  onContact,
  onIgnoredEnemyLeft,
  playerPositionRef,
  playerRadius,
}: {
  enemySymbols: readonly DungeonEnemySymbolDefinition[];
  enemySymbolRuntimesRef: MutableRefObject<Map<string, DungeonEnemySymbolRuntime>>;
  ignoredEnemySymbolId: string | null;
  isLocked: boolean;
  onContact: (symbolId: string) => void;
  onIgnoredEnemyLeft: () => void;
  playerPositionRef: MutableRefObject<Vector3>;
  playerRadius: number;
}) => {
  const activeContactIdRef = useRef<string | null>(null);

  useFrame(() => {
    if (isLocked) return;

    const currentPosition = playerPositionRef.current;
    const touchedSymbol =
      enemySymbols.find((symbol) => {
        const runtime = enemySymbolRuntimesRef.current.get(symbol.id);
        if (runtime?.aiState === "return") return false;
        const symbolPosition = runtime?.position ?? { x: symbol.position[0], z: symbol.position[2] };
        const distance = Math.hypot(currentPosition.x - symbolPosition.x, currentPosition.z - symbolPosition.z);
        return distance <= playerRadius + symbol.radius;
      }) ?? null;

    if (ignoredEnemySymbolId) {
      if (touchedSymbol?.id !== ignoredEnemySymbolId) {
        onIgnoredEnemyLeft();
      }
      activeContactIdRef.current = touchedSymbol?.id ?? null;
      return;
    }

    if (!touchedSymbol) {
      activeContactIdRef.current = null;
      return;
    }

    if (activeContactIdRef.current === touchedSymbol.id) return;

    activeContactIdRef.current = touchedSymbol.id;
    onContact(touchedSymbol.id);
  });

  return null;
};

export const DungeonScene = ({
  definition,
  initialDefeatedEnemySymbolIds,
  initialIgnoredEnemySymbolId,
  initialMapId,
  initialPlayerPosition,
  isInteractionLocked = false,
  onBattleRequest,
  onLocationChange,
  onNavigate,
  onRecipeRewardRequest,
}: {
  definition: DungeonDefinition;
  initialDefeatedEnemySymbolIds?: readonly string[];
  initialIgnoredEnemySymbolId?: string;
  initialMapId?: string;
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onBattleRequest: (request: BattleRequest) => void;
  onLocationChange?: (mapId: string, playerPosition: readonly [number, number, number]) => void;
  onNavigate: (destinationId: WorldDestinationId) => void;
  onRecipeRewardRequest?: (recipeIds: readonly RecipeId[]) => string | null;
}) => {
  const [currentMapId, setCurrentMapId] = useState(initialMapId ?? definition.initialMapId);
  const currentMap = useMemo(() => getDungeonMapById(definition, currentMapId), [currentMapId, definition]);
  const initialReturnMapId = initialMapId ?? definition.initialMapId;
  const unclampedPlayerSpawn =
    initialPlayerPosition && currentMap.id === initialReturnMapId ? initialPlayerPosition : currentMap.playerSpawn;
  const clampedSpawnPoint = clampWorldPointToMovementBounds(
    { x: unclampedPlayerSpawn[0], z: unclampedPlayerSpawn[2] },
    currentMap.movementBounds,
    currentMap.playerRadius,
  );
  const currentPlayerSpawn = [clampedSpawnPoint.x, unclampedPlayerSpawn[1], clampedSpawnPoint.z] as const;
  const playerPositionRef = useRef(new Vector3(...currentPlayerSpawn));
  const enemySymbolRuntimesRef = useRef(new Map<string, DungeonEnemySymbolRuntime>());
  const previousMapIdRef = useRef(currentMap.id);
  const [enemySymbolRenderData, setEnemySymbolRenderData] = useState(() => createEnemySymbolRenderData(currentMap));
  const [nearestInteractionId, setNearestInteractionId] = useState<string | null>(null);
  const [openedExitId, setOpenedExitId] = useState<string | null>(null);
  const [openedNpcId, setOpenedNpcId] = useState<string | null>(null);
  const [openedChestId, setOpenedChestId] = useState<string | null>(null);
  const [openedEnemySymbolId, setOpenedEnemySymbolId] = useState<string | null>(null);
  const [ignoredEnemySymbolId, setIgnoredEnemySymbolId] = useState<string | null>(initialIgnoredEnemySymbolId ?? null);
  const [defeatedEnemySymbolIds, setDefeatedEnemySymbolIds] = useState<readonly string[]>(initialDefeatedEnemySymbolIds ?? []);
  const [openedChestIds, setOpenedChestIds] = useState<readonly string[]>([]);
  const [messageText, setMessageText] = useState<string | null>(null);
  const [isStartingBattle, setIsStartingBattle] = useState(false);
  const interactions = useMemo(() => createDungeonInteractions(currentMap), [currentMap]);
  const nearestInteraction = interactions.find((interaction) => interaction.id === nearestInteractionId) ?? null;
  const openedExit = currentMap.exits.find((exit) => exit.id === openedExitId) ?? null;
  const openedNpc = currentMap.npcs.find((npc) => npc.id === openedNpcId) ?? null;
  const openedChest = currentMap.chests.find((chest) => chest.id === openedChestId) ?? null;
  const openedEnemySymbol = currentMap.enemySymbols.find((symbol) => symbol.id === openedEnemySymbolId) ?? null;
  const openedNpcDialogue = openedNpc ? definition.dialogues?.find((dialogue) => dialogue.id === openedNpc.dialogueId) ?? null : null;
  const activeEnemySymbols = currentMap.enemySymbols.filter((symbol) => !defeatedEnemySymbolIds.includes(symbol.id));
  const isPanelOpen = openedExit !== null || openedNpc !== null || openedChest !== null || openedEnemySymbol !== null || messageText !== null || isStartingBattle;
  const isPlayerLocked = isInteractionLocked || isPanelOpen;
  const handleEnemySymbolRuntimeChange = useCallback((symbolId: string, runtime: DungeonEnemySymbolRuntime) => {
    enemySymbolRuntimesRef.current.set(symbolId, runtime);
  }, []);

  useEffect(() => {
    if (previousMapIdRef.current === currentMap.id) return;

    previousMapIdRef.current = currentMap.id;
    const nextSpawn = clampWorldPointToMovementBounds(
      { x: currentMap.playerSpawn[0], z: currentMap.playerSpawn[2] },
      currentMap.movementBounds,
      currentMap.playerRadius,
    );
    playerPositionRef.current.set(nextSpawn.x, currentMap.playerSpawn[1], nextSpawn.z);
    enemySymbolRuntimesRef.current = new Map();
    setEnemySymbolRenderData(createEnemySymbolRenderData(currentMap));
    setNearestInteractionId(null);
    setOpenedExitId(null);
    setOpenedNpcId(null);
    setOpenedChestId(null);
    setOpenedEnemySymbolId(null);
    setIgnoredEnemySymbolId(null);
    setMessageText(null);
    setIsStartingBattle(false);
    setDefeatedEnemySymbolIds([]);
  }, [currentMap]);

  useEffect(() => {
    if (!onLocationChange) return undefined;

    const emitLocation = () => {
      const position = playerPositionRef.current;
      onLocationChange(currentMap.id, [position.x, position.y, position.z]);
    };

    emitLocation();
    const intervalId = window.setInterval(emitLocation, 500);
    return () => window.clearInterval(intervalId);
  }, [currentMap.id, onLocationChange]);

  const warpToMap = (mapId: string) => {
    const destinationMap = getDungeonMapById(definition, mapId);
    const destinationSpawn = clampWorldPointToMovementBounds(
      { x: destinationMap.playerSpawn[0], z: destinationMap.playerSpawn[2] },
      destinationMap.movementBounds,
      destinationMap.playerRadius,
    );
    setNearestInteractionId(null);
    setOpenedExitId(null);
    setOpenedNpcId(null);
    setOpenedChestId(null);
    setOpenedEnemySymbolId(null);
    setIgnoredEnemySymbolId(null);
    setMessageText(null);
    setIsStartingBattle(false);
    setDefeatedEnemySymbolIds([]);
    setCurrentMapId(destinationMap.id);
    enemySymbolRuntimesRef.current = new Map();
    setEnemySymbolRenderData(createEnemySymbolRenderData(destinationMap));
    playerPositionRef.current.set(destinationSpawn.x, destinationMap.playerSpawn[1], destinationSpawn.z);
  };

  const handleConfirmExit = (exit: DungeonExitDefinition) => {
    switch (exit.destination.type) {
      case "world":
        onNavigate(exit.destination.destinationId);
        return;
      case "dungeon-map":
        getDungeonMapById(definition, exit.destination.mapId);
        setNearestInteractionId(null);
        setOpenedExitId(null);
        setOpenedEnemySymbolId(null);
        setIgnoredEnemySymbolId(null);
        setMessageText(null);
        setCurrentMapId(exit.destination.mapId);
        return;
      case "message":
        setMessageText(exit.destination.message);
        setOpenedExitId(null);
        return;
      case "warp":
        warpToMap(exit.destination.mapId);
        return;
    }
  };

  const handleInteract = (targetId: string) => {
    const interaction = interactions.find((candidate) => candidate.id === targetId);
    if (!interaction) return;
    if (interaction.kind === "exit") setOpenedExitId(interaction.exit.id);
    if (interaction.kind === "npc") setOpenedNpcId(interaction.npc.id);
    if (interaction.kind === "chest") setOpenedChestId(interaction.chest.id);
  };

  const handleDeclineEncounter = () => {
    if (!openedEnemySymbol) return;
    setIgnoredEnemySymbolId(openedEnemySymbol.id);
    setOpenedEnemySymbolId(null);
  };

  function handleFightEncounter() {
    if (!openedEnemySymbol || isStartingBattle) return;

    setIsStartingBattle(true);
    const runtime = enemySymbolRuntimesRef.current.get(openedEnemySymbol.id);
    onBattleRequest(createDungeonBattleRequest({
      dungeonId: definition.id,
      encounterId: openedEnemySymbol.encounterId,
      enemySymbolId: openedEnemySymbol.id,
      encounterRandomRolls: runtime?.encounterRandomRolls,
      mapId: currentMap.id,
      playerPosition: [
        playerPositionRef.current.x,
        playerPositionRef.current.y,
        playerPositionRef.current.z,
      ],
    }));
  }

  function handleFightNpc(npc: DungeonNpcDefinition) {
    if (!npc.battleEncounterId || isStartingBattle) return;
    setIsStartingBattle(true);
    onBattleRequest(createDungeonBattleRequest({
      dungeonId: definition.id,
      encounterId: npc.battleEncounterId,
      enemySymbolId: npc.id,
      encounterRandomRolls: [0, 0],
      mapId: currentMap.id,
      playerPosition: [
        playerPositionRef.current.x,
        playerPositionRef.current.y,
        playerPositionRef.current.z,
      ],
    }));
  }

  const handleDeclineNpcBattle = (npc: DungeonNpcDefinition) => {
    if (npc.declineDestination?.type === "warp") {
      warpToMap(npc.declineDestination.mapId);
      return;
    }
    setOpenedNpcId(null);
  };

  function handleOpenChest(chest: DungeonChestDefinition) {
    if (openedChestIds.includes(chest.id)) {
      setMessageText(chest.openedMessage);
      setOpenedChestId(null);
      return;
    }

    const rewardMessage = onRecipeRewardRequest?.([chest.rewardRecipeId]) ?? chest.unopenedMessage;
    setOpenedChestIds((current) => Array.from(new Set([...current, chest.id])));
    setMessageText(rewardMessage);
    setOpenedChestId(null);
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || isKeyboardInputTarget(event.target)) return;
      const isConfirmKey = event.key === "Enter" || event.key === " " || event.key === "Spacebar" || event.key.toLowerCase() === "e";
      const isCancelKey = event.key === "Escape";

      if (isConfirmKey) {
        if (openedExit) {
          event.preventDefault();
          handleConfirmExit(openedExit);
          return;
        }
        if (openedNpc?.battleEncounterId) {
          event.preventDefault();
          handleFightNpc(openedNpc);
          return;
        }
        if (openedNpc) {
          event.preventDefault();
          setOpenedNpcId(null);
          return;
        }
        if (openedChest) {
          event.preventDefault();
          handleOpenChest(openedChest);
          return;
        }
        if (openedEnemySymbol) {
          event.preventDefault();
          handleFightEncounter();
          return;
        }
        if (messageText) {
          event.preventDefault();
          setMessageText(null);
          return;
        }
      }

      if (!isCancelKey) return;

      if (messageText) {
        event.preventDefault();
        setMessageText(null);
        return;
      }

      if (openedEnemySymbol) {
        event.preventDefault();
        setIgnoredEnemySymbolId(openedEnemySymbol.id);
        setOpenedEnemySymbolId(null);
        return;
      }

      if (openedExit) {
        event.preventDefault();
        setOpenedExitId(null);
        return;
      }

      if (openedNpc) {
        event.preventDefault();
        setOpenedNpcId(null);
        return;
      }

      if (openedChest) {
        event.preventDefault();
        setOpenedChestId(null);
        return;
      }

      const worldExit = currentMap.exits.find((exit) => exit.destination.type === "world");
      if (worldExit?.destination.type === "world") {
        event.preventDefault();
        onNavigate(worldExit.destination.destinationId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  // The panel handlers are intentionally read through the current panel state above.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMap.exits, messageText, onNavigate, openedChest, openedEnemySymbol, openedExit, openedNpc]);

  return (
    <section className="relative h-full w-full overflow-hidden bg-[#edc4d1]">
      <Canvas
        camera={{
          position: [...currentMap.camera.position],
          fov: currentMap.camera.fov,
          near: currentMap.camera.near,
          far: currentMap.camera.far,
        }}
        className="h-full w-full"
        shadows
        aria-label={`${currentMap.displayName} 3D探索エリア`}
      >
        <color attach="background" args={[currentMap.sky.color]} />
        <fog attach="fog" args={[currentMap.sky.color, currentMap.sky.fogNear, currentMap.sky.fogFar]} />
        <ambientLight intensity={currentMap.lighting.ambientIntensity} />
        <directionalLight
          castShadow
          intensity={currentMap.lighting.directionalIntensity}
          position={[...currentMap.lighting.directionalPosition]}
          shadow-mapSize-height={1024}
          shadow-mapSize-width={1024}
        />
        <Suspense fallback={null}>
          <DungeonEnvironment
            defeatedEnemySymbolIds={defeatedEnemySymbolIds}
            enemySymbolRenderData={enemySymbolRenderData}
            isInteractionLocked={isPlayerLocked}
            map={currentMap}
            onEnemySymbolRuntimeChange={handleEnemySymbolRuntimeChange}
            openedChestIds={openedChestIds}
            playerPositionRef={playerPositionRef}
          />
          <WorldWalkingPlayer
            key={currentMap.id}
            colliders={currentMap.colliders}
            initialPosition={currentPlayerSpawn}
            interactionTargets={interactions}
            isInteractionLocked={isPlayerLocked}
            movementBounds={currentMap.movementBounds}
            onInteract={handleInteract}
            onNearestTargetChange={setNearestInteractionId}
            outerRadius={currentMap.outerRadius}
            playerPositionRef={playerPositionRef}
            playerRadius={currentMap.playerRadius}
          />
          <DungeonEnemyContactWatcher
            enemySymbols={activeEnemySymbols}
            enemySymbolRuntimesRef={enemySymbolRuntimesRef}
            ignoredEnemySymbolId={ignoredEnemySymbolId}
            isLocked={isPlayerLocked}
            onContact={setOpenedEnemySymbolId}
            onIgnoredEnemyLeft={() => setIgnoredEnemySymbolId(null)}
            playerPositionRef={playerPositionRef}
            playerRadius={currentMap.playerRadius}
          />
          <WorldFollowCamera
            fixedLookAtZ={currentMap.camera.fixedLookAtZ}
            fixedZ={currentMap.camera.fixedZ}
            followZStrength={currentMap.camera.followZStrength}
            height={currentMap.camera.followHeight}
            horizontalClamp={currentMap.camera.horizontalClamp}
            lookAtHeight={currentMap.camera.lookAtHeight}
            playerPositionRef={playerPositionRef}
            resetKey={currentMap.id}
            trailingZ={currentMap.camera.trailingZ}
          />
          {nearestInteraction ? (
            <Html center distanceFactor={8} position={nearestInteraction.markerPosition} transform={false}>
              <div className="pointer-events-none translate-y-[-48px] whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-4 py-2 text-sm font-black text-[#3b2414] shadow-[0_4px_0_rgba(107,68,36,0.35)]">
                E {nearestInteraction.kind === "npc" ? "はなす" : "しらべる"}
              </div>
            </Html>
          ) : null}
        </Suspense>
      </Canvas>

      {openedExit ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">出口</p>
          <h2 className="mt-1 text-2xl font-black">{openedExit.label}</h2>
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">
            {openedExit.confirmMessage}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleConfirmExit(openedExit)}
              className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
            >
              はい
            </button>
            <button
              type="button"
              onClick={() => setOpenedExitId(null)}
              className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
            >
              いいえ
            </button>
          </div>
        </div>
      ) : null}

      {openedNpc ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">会話</p>
          <h2 className="mt-1 text-2xl font-black">{openedNpc.displayName}</h2>
          <p className="mt-3 whitespace-pre-line rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">
            {(openedNpcDialogue?.lines ?? []).join("\n")}
          </p>
          {openedNpc.battleEncounterId ? (
            <>
              <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">
                {openedNpc.battleConfirmMessage ?? "戦いますか？"}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleFightNpc(openedNpc)}
                  className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
                >
                  はい
                </button>
                <button
                  type="button"
                  onClick={() => handleDeclineNpcBattle(openedNpc)}
                  className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
                >
                  いいえ
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setOpenedNpcId(null)}
              className="mt-4 min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
            >
              閉じる
            </button>
          )}
        </div>
      ) : null}

      {openedChest ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">宝箱</p>
          <h2 className="mt-1 text-2xl font-black">{openedChest.label}</h2>
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">
            {openedChestIds.includes(openedChest.id) ? openedChest.openedMessage : "開けますか？"}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleOpenChest(openedChest)}
              className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
            >
              はい
            </button>
            <button
              type="button"
              onClick={() => setOpenedChestId(null)}
              className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
            >
              いいえ
            </button>
          </div>
        </div>
      ) : null}

      {openedEnemySymbol ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="text-sm font-black tracking-[0.16em] text-[#90602d]">エンカウント</p>
          <h2 className="mt-1 text-2xl font-black">敵があらわれた！</h2>
          <p className="mt-3 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">
            戦いますか？
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleFightEncounter}
              className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
            >
              戦う
            </button>
            <button
              type="button"
              onClick={handleDeclineEncounter}
              className="min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
            >
              戦わない
            </button>
          </div>
        </div>
      ) : null}

      {messageText ? (
        <div className="absolute inset-x-4 bottom-4 rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 text-[#3b2414] shadow-[0_6px_0_#6b4424]">
          <p className="whitespace-pre-line rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-black">
            {messageText}
          </p>
          <button
            type="button"
            onClick={() => setMessageText(null)}
            className="mt-4 min-h-11 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-6 text-sm font-black shadow-[0_4px_0_#623716]"
          >
            閉じる
          </button>
        </div>
      ) : null}
    </section>
  );
};
