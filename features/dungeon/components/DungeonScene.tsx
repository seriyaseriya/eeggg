"use client";

import { Html } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Vector3 } from "three";
import { DungeonEnemySymbol } from "@/features/dungeon/components/DungeonEnemySymbol";
import type {
  DungeonDefinition,
  DungeonEnemySymbolDefinition,
  DungeonExitDefinition,
  DungeonMapDefinition,
} from "@/features/dungeon/logic/dungeonDefinition";
import { createDungeonBattleRequest, type BattleRequest } from "@/features/battle/logic/battleNavigation";
import { WorldFollowCamera } from "@/features/world/components/WorldFollowCamera";
import { WorldWalkingPlayer } from "@/features/world/components/WorldWalkingPlayer";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const getDungeonMapById = (definition: DungeonDefinition, mapId: string): DungeonMapDefinition => {
  const map = definition.maps.find((candidate) => candidate.id === mapId);
  if (!map) throw new RangeError(`Unknown dungeon map id: ${mapId}`);
  return map;
};

const DungeonEnvironment = ({ map }: { map: DungeonMapDefinition }) => (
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

    {map.exits.map((exit) => (
      <Html key={exit.id} center distanceFactor={10} position={exit.markerPosition} transform={false}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-3 py-1 text-xs font-black text-[#3b2414] shadow-[0_3px_0_rgba(107,68,36,0.35)]">
          {exit.label}
        </div>
      </Html>
    ))}

    {map.enemySymbols.map((symbol) => (
      <DungeonEnemySymbol key={symbol.id} symbol={symbol} />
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

const DungeonEnemyContactWatcher = ({
  enemySymbols,
  ignoredEnemySymbolId,
  isLocked,
  onContact,
  onIgnoredEnemyLeft,
  playerPositionRef,
  playerRadius,
}: {
  enemySymbols: readonly DungeonEnemySymbolDefinition[];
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
        const distance = Math.hypot(currentPosition.x - symbol.position[0], currentPosition.z - symbol.position[2]);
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
  initialIgnoredEnemySymbolId,
  initialMapId,
  initialPlayerPosition,
  isInteractionLocked = false,
  onBattleRequest,
  onLocationChange,
  onNavigate,
}: {
  definition: DungeonDefinition;
  initialIgnoredEnemySymbolId?: string;
  initialMapId?: string;
  initialPlayerPosition?: readonly [number, number, number];
  isInteractionLocked?: boolean;
  onBattleRequest: (request: BattleRequest) => void;
  onLocationChange?: (mapId: string, playerPosition: readonly [number, number, number]) => void;
  onNavigate: (destinationId: WorldDestinationId) => void;
}) => {
  const [currentMapId, setCurrentMapId] = useState(initialMapId ?? definition.initialMapId);
  const currentMap = useMemo(() => getDungeonMapById(definition, currentMapId), [currentMapId, definition]);
  const initialReturnMapId = initialMapId ?? definition.initialMapId;
  const currentPlayerSpawn =
    initialPlayerPosition && currentMap.id === initialReturnMapId ? initialPlayerPosition : currentMap.playerSpawn;
  const playerPositionRef = useRef(new Vector3(...currentPlayerSpawn));
  const previousMapIdRef = useRef(currentMap.id);
  const [nearestExitId, setNearestExitId] = useState<string | null>(null);
  const [openedExitId, setOpenedExitId] = useState<string | null>(null);
  const [openedEnemySymbolId, setOpenedEnemySymbolId] = useState<string | null>(null);
  const [ignoredEnemySymbolId, setIgnoredEnemySymbolId] = useState<string | null>(initialIgnoredEnemySymbolId ?? null);
  const [messageText, setMessageText] = useState<string | null>(null);
  const nearestExit = currentMap.exits.find((exit) => exit.id === nearestExitId) ?? null;
  const openedExit = currentMap.exits.find((exit) => exit.id === openedExitId) ?? null;
  const openedEnemySymbol = currentMap.enemySymbols.find((symbol) => symbol.id === openedEnemySymbolId) ?? null;
  const isPanelOpen = openedExit !== null || openedEnemySymbol !== null || messageText !== null;
  const isPlayerLocked = isInteractionLocked || isPanelOpen;

  useEffect(() => {
    if (previousMapIdRef.current === currentMap.id) return;

    previousMapIdRef.current = currentMap.id;
    playerPositionRef.current.set(...currentMap.playerSpawn);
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

  const handleConfirmExit = (exit: DungeonExitDefinition) => {
    switch (exit.destination.type) {
      case "world":
        onNavigate(exit.destination.destinationId);
        return;
      case "dungeon-map":
        getDungeonMapById(definition, exit.destination.mapId);
        setNearestExitId(null);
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
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || isKeyboardInputTarget(event.target) || event.key !== "Escape") return;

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

      const worldExit = currentMap.exits.find((exit) => exit.destination.type === "world");
      if (worldExit?.destination.type === "world") {
        event.preventDefault();
        onNavigate(worldExit.destination.destinationId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentMap.exits, messageText, onNavigate, openedEnemySymbol, openedExit]);

  const handleDeclineEncounter = () => {
    if (!openedEnemySymbol) return;
    setIgnoredEnemySymbolId(openedEnemySymbol.id);
    setOpenedEnemySymbolId(null);
  };

  const handleFightEncounter = () => {
    if (!openedEnemySymbol) return;

    onBattleRequest(createDungeonBattleRequest({
      dungeonId: definition.id,
      encounterId: openedEnemySymbol.encounterId,
      enemySymbolId: openedEnemySymbol.id,
      mapId: currentMap.id,
      playerPosition: [
        playerPositionRef.current.x,
        playerPositionRef.current.y,
        playerPositionRef.current.z,
      ],
    }));
  };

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
          <DungeonEnvironment map={currentMap} />
          <WorldWalkingPlayer
            key={currentMap.id}
            colliders={currentMap.colliders}
            initialPosition={currentPlayerSpawn}
            interactionTargets={currentMap.exits}
            isInteractionLocked={isPlayerLocked}
            onInteract={setOpenedExitId}
            onNearestTargetChange={setNearestExitId}
            outerRadius={currentMap.outerRadius}
            playerPositionRef={playerPositionRef}
            playerRadius={currentMap.playerRadius}
          />
          <DungeonEnemyContactWatcher
            enemySymbols={currentMap.enemySymbols}
            ignoredEnemySymbolId={ignoredEnemySymbolId}
            isLocked={isPlayerLocked}
            onContact={setOpenedEnemySymbolId}
            onIgnoredEnemyLeft={() => setIgnoredEnemySymbolId(null)}
            playerPositionRef={playerPositionRef}
            playerRadius={currentMap.playerRadius}
          />
          <WorldFollowCamera
            height={currentMap.camera.followHeight}
            playerPositionRef={playerPositionRef}
            trailingZ={currentMap.camera.trailingZ}
          />
          {nearestExit ? (
            <Html center distanceFactor={8} position={nearestExit.markerPosition} transform={false}>
              <div className="pointer-events-none translate-y-[-48px] whitespace-nowrap rounded-full border-2 border-[#6b4424] bg-[#fff4d4] px-4 py-2 text-sm font-black text-[#3b2414] shadow-[0_4px_0_rgba(107,68,36,0.35)]">
                E しらべる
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
