"use client";

import type { ChangeEvent, PointerEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MAP_EDITOR_ENEMY_OPTIONS,
  MAP_EDITOR_INITIAL_MAP,
  MAP_EDITOR_MAP_OPTIONS,
  MAP_EDITOR_NPC_OPTIONS,
  MAP_EDITOR_WORLD_DESTINATION_OPTIONS,
} from "@/features/map-editor/logic/mapEditorData";
import {
  getMapEditorViewportTransform,
  screenPointToMapPoint,
} from "@/features/map-editor/logic/mapEditorCoordinates";
import {
  createStage2DMapExportJson,
  parseStage2DMapExportJson,
  toEditableStage2DMapDefinition,
} from "@/features/map-editor/logic/mapEditorSerialization";
import type {
  EditableStage2DMapDefinition,
  MapEditorDragState,
  MapEditorElementRef,
  MapEditorTool,
} from "@/features/map-editor/logic/mapEditorTypes";
import type {
  Stage2DPoint,
  Stage2DRect,
} from "@/features/stage-2d/logic/stage2DDefinition";
import { getStage2DMapAssetWarnings } from "@/features/stage-2d/logic/stage2DMapValidation";
import { SAKURA_STAGE_DIALOGUES } from "@/features/sakura-stage/logic/sakuraStageDialogues";

const rectSize = { width: 160, height: 84 };
const defaultPlayerPerspective = {
  enabled: true,
  farY: 0,
  nearY: 1,
  farScale: 0.65,
  nearScale: 1,
};

const isSameElement = (a: MapEditorElementRef | null, b: MapEditorElementRef) =>
  a?.kind === b.kind && a.id === b.id;

const createUniqueId = (prefix: string, existingIds: readonly string[]) => {
  const usedIds = new Set(existingIds);
  for (let index = 1; index < 10000; index += 1) {
    const id = `${prefix}-${String(index).padStart(2, "0")}`;
    if (!usedIds.has(id)) return id;
  }
  throw new Error(`Could not create a unique ${prefix} id.`);
};

const createPrimarySpawnId = (mapId: string) => `${mapId}-player-spawn`;

const getPrimarySpawnId = (mapData: EditableStage2DMapDefinition) =>
  mapData.spawnPoints[0]?.id ?? createPrimarySpawnId(mapData.mapId);

const isPrimarySpawn = (mapData: EditableStage2DMapDefinition, spawnId: string) =>
  mapData.spawnPoints[0]?.id === spawnId;

const getWorldDestinationSpawnOptions = (mapId: string) =>
  MAP_EDITOR_WORLD_DESTINATION_OPTIONS.find((option) => option.mapId === mapId)?.spawnPoints ?? null;

const isMapEditorStageMapId = (mapId: string) => MAP_EDITOR_MAP_OPTIONS.some((option) => option.mapId === mapId);

const moveRect = (bounds: Stage2DRect, position: Stage2DPoint): Stage2DRect => ({
  ...bounds,
  x: position.x - bounds.width / 2,
  y: position.y - bounds.height / 2,
});

const clampRect = (bounds: Stage2DRect, mapWidth: number, mapHeight: number): Stage2DRect => ({
  ...bounds,
  width: Math.max(32, Math.min(bounds.width, mapWidth)),
  height: Math.max(32, Math.min(bounds.height, mapHeight)),
  x: Math.min(mapWidth - Math.max(32, bounds.width), Math.max(0, bounds.x)),
  y: Math.min(mapHeight - Math.max(32, bounds.height), Math.max(0, bounds.y)),
});

const downloadJson = (filename: string, source: string) => {
  const blob = new Blob([source], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

const readMapEditorApiResponse = async (
  response: Response,
): Promise<{ error?: string; mapData?: unknown; ok?: boolean; revision?: string }> => {
  const source = await response.text();
  if (source.trim().length === 0) return {};
  try {
    return JSON.parse(source) as { error?: string; mapData?: unknown; ok?: boolean };
  } catch {
    return { error: source };
  }
};

export const Stage2DMapEditor = () => {
  const [mapData, setMapData] = useState<EditableStage2DMapDefinition>(() =>
    toEditableStage2DMapDefinition(MAP_EDITOR_INITIAL_MAP),
  );
  const [selectedMapId, setSelectedMapId] = useState(MAP_EDITOR_INITIAL_MAP.mapId);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [loadedMapId, setLoadedMapId] = useState<string | null>(null);
  const [loadedRevision, setLoadedRevision] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<MapEditorTool>("select");
  const [selectedElement, setSelectedElement] = useState<MapEditorElementRef | null>({
    kind: "spawn",
    id: getPrimarySpawnId(toEditableStage2DMapDefinition(MAP_EDITOR_INITIAL_MAP)),
  });
  const [selectedNpcFoodId, setSelectedNpcFoodId] = useState(MAP_EDITOR_NPC_OPTIONS[0].foodId);
  const [selectedEnemyOption, setSelectedEnemyOption] = useState(MAP_EDITOR_ENEMY_OPTIONS[0]);
  const [destinationMapDataById, setDestinationMapDataById] = useState<Record<string, EditableStage2DMapDefinition>>({
    [MAP_EDITOR_INITIAL_MAP.mapId]: toEditableStage2DMapDefinition(MAP_EDITOR_INITIAL_MAP),
  });
  const [showWalkMask, setShowWalkMask] = useState(false);
  const [showForeground, setShowForeground] = useState(true);
  const [importError, setImportError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [entityIdError, setEntityIdError] = useState<string | null>(null);
  const [exportJson, setExportJson] = useState(() => createStage2DMapExportJson(toEditableStage2DMapDefinition(MAP_EDITOR_INITIAL_MAP)));
  const [containerSize, setContainerSize] = useState({ width: 1, height: 1 });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<MapEditorDragState | null>(null);
  const transform = useMemo(
    () =>
      getMapEditorViewportTransform({
        containerHeight: containerSize.height,
        containerWidth: containerSize.width,
        mapHeight: mapData.background.height,
        mapWidth: mapData.background.width,
      }),
    [containerSize.height, containerSize.width, mapData.background.height, mapData.background.width],
  );

  const renderedMapStyle = {
    height: mapData.background.height * transform.scale,
    left: transform.offsetX,
    top: transform.offsetY,
    width: mapData.background.width * transform.scale,
  };
  const assetWarnings = useMemo(() => getStage2DMapAssetWarnings(mapData), [mapData]);
  const destinationMapOptions = useMemo(
    () => [
      ...MAP_EDITOR_MAP_OPTIONS.map((option) => ({
        displayName: option.displayName,
        mapId: option.mapId,
      })),
      ...MAP_EDITOR_WORLD_DESTINATION_OPTIONS.map((option) => ({
        displayName: option.displayName,
        mapId: option.mapId,
      })),
    ],
    [],
  );

  const toMapPoint = useCallback(
    (event: Pick<PointerEvent, "clientX" | "clientY">): Stage2DPoint | null => {
      const container = containerRef.current;
      if (!container) return null;
      return screenPointToMapPoint({
        clientX: event.clientX,
        clientY: event.clientY,
        containerRect: container.getBoundingClientRect(),
        mapHeight: mapData.background.height,
        mapWidth: mapData.background.width,
        transform,
      });
    },
    [mapData.background.height, mapData.background.width, transform],
  );

  const updateExportJson = useCallback((nextMapData: EditableStage2DMapDefinition) => {
    setExportJson(createStage2DMapExportJson(nextMapData));
  }, []);

  const setMapDataAndExport = useCallback(
    (updater: (current: EditableStage2DMapDefinition) => EditableStage2DMapDefinition) => {
      setMapData((current) => {
        const next = updater(current);
        updateExportJson(next);
        setHasUnsavedChanges(true);
        return next;
      });
    },
    [updateExportJson],
  );

  const replaceMapData = useCallback(
    (
      nextMapData: EditableStage2DMapDefinition,
      nextHasUnsavedChanges = false,
      markAsLoaded = true,
      nextRevision?: string | null,
    ) => {
      setMapData(nextMapData);
      setDestinationMapDataById((current) => ({ ...current, [nextMapData.mapId]: nextMapData }));
      setSelectedMapId(nextMapData.mapId);
      setLoadedMapId(markAsLoaded ? nextMapData.mapId : null);
      if (markAsLoaded) {
        if (nextRevision !== undefined) setLoadedRevision(nextRevision);
      } else {
        setLoadedRevision(null);
      }
      setLoadError(null);
      setEntityIdError(null);
      updateExportJson(nextMapData);
      setHasUnsavedChanges(nextHasUnsavedChanges);
      setSelectedElement({ kind: "spawn", id: getPrimarySpawnId(nextMapData) });
    },
    [updateExportJson],
  );

  const fetchMapData = useCallback(async (mapId: string) => {
    const response = await fetch(`/api/dev/map-editor?mapId=${encodeURIComponent(mapId)}`, {
      method: "GET",
    });
    const payload = await readMapEditorApiResponse(response);
    if (!response.ok) throw new Error(payload.error ?? "Load failed.");
    if (typeof payload.revision !== "string") throw new Error("Load failed: MapData revision is missing.");
    return {
      mapData: parseStage2DMapExportJson(JSON.stringify(payload.mapData)),
      revision: payload.revision,
    };
  }, []);

  const loadMapData = useCallback(
    async (mapId: string) => {
      setSaveMessage("Loading...");
      try {
        const loaded = await fetchMapData(mapId);
        replaceMapData(loaded.mapData, false, true, loaded.revision);
        setSaveMessage("Loaded.");
        setImportError(null);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Load failed.";
        setLoadError(message);
        setSaveMessage(message);
      }
    },
    [fetchMapData, replaceMapData],
  );

  const handleMapSelectionChange = (nextMapId: string) => {
    if (nextMapId === selectedMapId) return;
    if (hasUnsavedChanges && !window.confirm("未保存の変更があります。マップを切り替えると変更は失われます。")) return;
    void loadMapData(nextMapId);
  };

  const saveMapData = useCallback(async () => {
    if (loadError || loadedMapId !== selectedMapId || mapData.mapId !== selectedMapId) {
      setSaveMessage("Save blocked: load the selected canonical MapData JSON before saving.");
      return;
    }
    if (!loadedRevision) {
      setSaveMessage("Save blocked: reload the selected MapData before saving.");
      return;
    }
    setSaveMessage("Saving...");
    try {
      const response = await fetch("/api/dev/map-editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapId: selectedMapId, mapData, expectedRevision: loadedRevision }),
      });
      const payload = await readMapEditorApiResponse(response);
      if (!response.ok) throw new Error(payload.error ?? "Save failed.");
      if (typeof payload.revision !== "string") throw new Error("Save failed: MapData revision is missing.");
      const savedMapData = parseStage2DMapExportJson(JSON.stringify(payload.mapData ?? mapData));
      replaceMapData(savedMapData, false, true, payload.revision);
      setSaveMessage("Saved.");
      setImportError(null);
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : "Save failed.");
    }
  }, [loadError, loadedMapId, loadedRevision, mapData, replaceMapData, selectedMapId]);

  const reloadMapData = useCallback(async () => {
    setSaveMessage("Reloading...");
    try {
      const reloaded = await fetchMapData(mapData.mapId);
      replaceMapData(reloaded.mapData, false, true, reloaded.revision);
      setSaveMessage("Reloaded.");
      setImportError(null);
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : "Reload failed.");
    }
  }, [fetchMapData, mapData.mapId, replaceMapData]);

  const updateBackgroundField = (field: "src" | "width" | "height", value: string) => {
    setMapDataAndExport((current) => ({
      ...current,
      background: {
        ...current.background,
        [field]: field === "src" ? value : Math.max(1, Number(value)),
      },
    }));
  };

  const updateForegroundField = (field: "src" | "width" | "height", value: string) => {
    setMapDataAndExport((current) => {
      const foreground = current.foreground ?? {
        src: "",
        width: current.background.width,
        height: current.background.height,
      };
      return {
        ...current,
        foreground: {
          ...foreground,
          [field]: field === "src" ? value : Math.max(1, Number(value)),
        },
      };
    });
  };

  const clearForeground = () => {
    setMapDataAndExport((current) => {
      return { ...current, foreground: null };
    });
  };

  const updateWalkMaskField = (field: "src" | "width" | "height", value: string) => {
    setMapDataAndExport((current) => ({
      ...current,
      walkMask: {
        ...current.walkMask,
        [field]: field === "src" ? value : Math.max(1, Number(value)),
      },
    }));
  };

  const updateWalkMaskType = (type: EditableStage2DMapDefinition["walkMask"]["type"]) => {
    setMapDataAndExport((current) => ({
      ...current,
      walkMask:
        type === "image"
          ? {
              type: "image",
              src: current.walkMask.type === "image" ? current.walkMask.src : "",
              width: current.walkMask.width,
              height: current.walkMask.height,
            }
          : {
              type: "prototype",
              width: current.walkMask.width,
              height: current.walkMask.height,
              walkableRects:
                current.walkMask.type === "prototype"
                  ? current.walkMask.walkableRects
                  : [{ x: 0, y: 0, width: current.walkMask.width, height: current.walkMask.height }],
            },
    }));
  };

  const updatePlayerScale = (value: string) => {
    const nextScale = Number(value);
    if (!Number.isFinite(nextScale)) return;
    setMapDataAndExport((current) => ({
      ...current,
      playerScale: Math.max(0.1, nextScale),
    }));
  };

  const updatePlayerMoveSpeedMultiplier = (value: string) => {
    const nextMultiplier = Number(value);
    if (!Number.isFinite(nextMultiplier)) return;
    setMapDataAndExport((current) => ({
      ...current,
      playerMoveSpeedMultiplier: Math.max(0.1, nextMultiplier),
    }));
  };

  const updateVerticalSpeedMultiplier = (value: string) => {
    const nextMultiplier = Number(value);
    if (!Number.isFinite(nextMultiplier)) return;
    setMapDataAndExport((current) => ({
      ...current,
      verticalSpeedMultiplier: Math.max(0.1, nextMultiplier),
    }));
  };

  const updatePlayerPerspectiveField = (
    field: "enabled" | "farY" | "nearY" | "farScale" | "nearScale",
    value: boolean | string,
  ) => {
    setMapDataAndExport((current) => {
      const currentPerspective = current.playerPerspective ?? {
        ...defaultPlayerPerspective,
        nearY: current.background.height,
      };
      const nextValue = typeof value === "boolean" ? value : Number(value);
      if (typeof nextValue === "number" && !Number.isFinite(nextValue)) return current;
      const nextPerspective = {
        ...currentPerspective,
        [field]: typeof nextValue === "number" && (field === "farScale" || field === "nearScale")
          ? Math.max(0.1, nextValue)
          : nextValue,
      };
      if (nextPerspective.nearY <= nextPerspective.farY) {
        if (field === "farY") nextPerspective.nearY = nextPerspective.farY + 1;
        if (field === "nearY") nextPerspective.farY = nextPerspective.nearY - 1;
      }
      return {
        ...current,
        playerPerspective: nextPerspective,
      };
    });
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setContainerSize({
        width: Math.max(1, entry.contentRect.width),
        height: Math.max(1, entry.contentRect.height),
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const selectAndDrag = (
    event: PointerEvent<HTMLElement>,
    element: MapEditorElementRef,
    mode: MapEditorDragState["mode"],
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const point = toMapPoint(event);
    if (!point) return;
    const offset = (() => {
      if (element.kind === "spawn") {
        const spawn = mapData.spawnPoints.find((candidate) => candidate.id === element.id);
        return spawn ? { offsetX: point.x - spawn.position.x, offsetY: point.y - spawn.position.y } : { offsetX: 0, offsetY: 0 };
      }
      if (element.kind === "npc") {
        const npc = mapData.npcs.find((candidate) => candidate.id === element.id);
        return npc ? { offsetX: point.x - npc.position.x, offsetY: point.y - npc.position.y } : { offsetX: 0, offsetY: 0 };
      }
      if (element.kind === "enemy") {
        const enemy = mapData.enemies.find((candidate) => candidate.id === element.id);
        return enemy
          ? { offsetX: point.x - enemy.spawnPosition.x, offsetY: point.y - enemy.spawnPosition.y }
          : { offsetX: 0, offsetY: 0 };
      }
      const bounds = element.kind === "exit"
        ? mapData.exits.find((candidate) => candidate.id === element.id)?.bounds
        : element.kind === "eventPoint"
          ? mapData.eventPoints.find((candidate) => candidate.id === element.id)?.bounds
          : mapData.safeAreas.find((candidate) => candidate.id === element.id)?.bounds;
      return bounds ? { offsetX: point.x - bounds.x, offsetY: point.y - bounds.y } : { offsetX: 0, offsetY: 0 };
    })();
    setSelectedElement(element);
    dragStateRef.current = { element, mode, ...offset };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleMapPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const point = toMapPoint(event);
    if (!point) return;
    if (selectedTool === "select") {
      setSelectedElement(null);
      return;
    }

    if (selectedTool === "spawn") {
      const id = createUniqueId("spawn", mapData.spawnPoints.map((spawn) => spawn.id));
      setMapDataAndExport((current) => {
        const spawnPoint = { id, position: point, facing: current.playerSpawn.facing };
        const shouldUpdatePrimarySpawn = current.spawnPoints.length === 0;
        return {
          ...current,
          playerSpawn: shouldUpdatePrimarySpawn ? { ...current.playerSpawn, x: point.x, y: point.y } : current.playerSpawn,
          spawnPoints: [...current.spawnPoints, spawnPoint],
        };
      });
      setSelectedElement({ kind: "spawn", id });
      return;
    }

    if (selectedTool === "npc") {
      const id = createUniqueId("npc", mapData.npcs.map((npc) => npc.id));
      setMapDataAndExport((current) => ({
        ...current,
        npcs: [...current.npcs, { id, foodId: selectedNpcFoodId, position: point }],
      }));
      setSelectedElement({ kind: "npc", id });
      return;
    }

    if (selectedTool === "exit") {
      const id = createUniqueId("exit", mapData.exits.map((exit) => exit.id));
      setMapDataAndExport((current) => ({
        ...current,
        exits: [
          ...current.exits,
          {
            id,
            bounds: clampRect(moveRect({ x: point.x, y: point.y, ...rectSize }, point), current.background.width, current.background.height),
            destinationMapId: "sakura-residential-area",
            destinationSpawnId: "default",
          },
        ],
      }));
      setSelectedElement({ kind: "exit", id });
      return;
    }

    if (selectedTool === "enemy") {
      const id = createUniqueId("enemy", mapData.enemies.map((enemy) => enemy.id));
      setMapDataAndExport((current) => ({
        ...current,
        enemies: [
          ...current.enemies,
          {
            id,
            foodId: selectedEnemyOption.foodId,
            displayName: selectedEnemyOption.label,
            encounterId: selectedEnemyOption.encounterId,
            spawnPosition: point,
            detectRadius: 280,
            chaseRadius: 520,
            contactRadius: 46,
            moveSpeedPixelsPerSecond: 150,
          },
        ],
      }));
      setSelectedElement({ kind: "enemy", id });
      return;
    }

    if (selectedTool === "safeArea") {
      const id = createUniqueId("safe-area", mapData.safeAreas.map((safeArea) => safeArea.id));
      setMapDataAndExport((current) => ({
        ...current,
        safeAreas: [
          ...current.safeAreas,
          {
            id,
            bounds: clampRect(
              moveRect({ x: point.x, y: point.y, width: 220, height: 140 }, point),
              current.background.width,
              current.background.height,
            ),
          },
        ],
      }));
      setSelectedElement({ kind: "safeArea", id });
      return;
    }

    const id = createUniqueId("event-point", mapData.eventPoints.map((eventPoint) => eventPoint.id));
    setMapDataAndExport((current) => ({
      ...current,
      eventPoints: [
        ...current.eventPoints,
        {
          id,
          eventId: "sakura-entrance-event",
          activation: "interact",
          bounds: clampRect(moveRect({ x: point.x, y: point.y, ...rectSize }, point), current.background.width, current.background.height),
        },
      ],
    }));
    setSelectedElement({ kind: "eventPoint", id });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    const point = toMapPoint(event);
    if (!dragState || !point) return;

    setMapDataAndExport((current) => {
      if (dragState.element.kind === "spawn") {
        const position = {
          x: Math.min(current.background.width, Math.max(0, point.x - dragState.offsetX)),
          y: Math.min(current.background.height, Math.max(0, point.y - dragState.offsetY)),
        };
        return {
          ...current,
          playerSpawn: isPrimarySpawn(current, dragState.element.id) ? { ...current.playerSpawn, ...position } : current.playerSpawn,
          spawnPoints: current.spawnPoints.map((spawn) =>
            spawn.id === dragState.element.id ? { ...spawn, position } : spawn,
          ),
        };
      }

      if (dragState.element.kind === "npc") {
        const position = {
          x: Math.min(current.background.width, Math.max(0, point.x - dragState.offsetX)),
          y: Math.min(current.background.height, Math.max(0, point.y - dragState.offsetY)),
        };
        return {
          ...current,
          npcs: current.npcs.map((npc) =>
            npc.id === dragState.element.id ? { ...npc, position } : npc,
          ),
        };
      }

      if (dragState.element.kind === "enemy") {
        const spawnPosition = {
          x: Math.min(current.background.width, Math.max(0, point.x - dragState.offsetX)),
          y: Math.min(current.background.height, Math.max(0, point.y - dragState.offsetY)),
        };
        return {
          ...current,
          enemies: current.enemies.map((enemy) =>
            enemy.id === dragState.element.id ? { ...enemy, spawnPosition } : enemy,
          ),
        };
      }

      const updateBounds = (bounds: Stage2DRect) => {
        if (dragState.mode === "resize") {
          return clampRect({
            ...bounds,
            width: point.x - bounds.x,
            height: point.y - bounds.y,
          }, current.background.width, current.background.height);
        }
        return clampRect({
          ...bounds,
          x: point.x - dragState.offsetX,
          y: point.y - dragState.offsetY,
        }, current.background.width, current.background.height);
      };

      if (dragState.element.kind === "exit") {
        return {
          ...current,
          exits: current.exits.map((exit) =>
            exit.id === dragState.element.id ? { ...exit, bounds: updateBounds(exit.bounds) } : exit,
          ),
        };
      }

      if (dragState.element.kind === "eventPoint") {
        return {
          ...current,
          eventPoints: current.eventPoints.map((eventPoint) =>
            eventPoint.id === dragState.element.id
              ? { ...eventPoint, bounds: updateBounds(eventPoint.bounds) }
              : eventPoint,
          ),
        };
      }

      return {
        ...current,
        safeAreas: current.safeAreas.map((safeArea) =>
          safeArea.id === dragState.element.id ? { ...safeArea, bounds: updateBounds(safeArea.bounds) } : safeArea,
        ),
      };
    });
  };

  const clearDragState = () => {
    dragStateRef.current = null;
  };

  const deleteSelectedElement = useCallback(() => {
    const element = selectedElement;
    if (!element || element.kind === "spawn") return;
    setMapDataAndExport((current) => {
      if (element.kind === "npc") return { ...current, npcs: current.npcs.filter((npc) => npc.id !== element.id) };
      if (element.kind === "exit") return { ...current, exits: current.exits.filter((exit) => exit.id !== element.id) };
      if (element.kind === "eventPoint") {
        return { ...current, eventPoints: current.eventPoints.filter((eventPoint) => eventPoint.id !== element.id) };
      }
      if (element.kind === "enemy") return { ...current, enemies: current.enemies.filter((enemy) => enemy.id !== element.id) };
      return { ...current, safeAreas: current.safeAreas.filter((safeArea) => safeArea.id !== element.id) };
    });
    setSelectedElement(null);
  }, [selectedElement, setMapDataAndExport]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      if (event.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
      event.preventDefault();
      deleteSelectedElement();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteSelectedElement]);

  const updateSelectedRectField = (field: keyof Stage2DRect, value: number) => {
    const element = selectedElement;
    if (!element || (element.kind !== "exit" && element.kind !== "eventPoint" && element.kind !== "safeArea")) return;
    setMapDataAndExport((current) => {
      if (element.kind === "exit") {
        return {
          ...current,
          exits: current.exits.map((exit) =>
            exit.id === element.id
              ? { ...exit, bounds: clampRect({ ...exit.bounds, [field]: value }, current.background.width, current.background.height) }
              : exit,
          ),
        };
      }
      if (element.kind === "eventPoint") {
        return {
          ...current,
          eventPoints: current.eventPoints.map((eventPoint) =>
            eventPoint.id === element.id
              ? { ...eventPoint, bounds: clampRect({ ...eventPoint.bounds, [field]: value }, current.background.width, current.background.height) }
              : eventPoint,
          ),
        };
      }
      return {
        ...current,
        safeAreas: current.safeAreas.map((safeArea) =>
          safeArea.id === element.id
            ? { ...safeArea, bounds: clampRect({ ...safeArea.bounds, [field]: value }, current.background.width, current.background.height) }
            : safeArea,
        ),
      };
    });
  };

  const updateSelectedExitDestinationSpawn = (destinationSpawnId: string) => {
    const element = selectedElement;
    if (!element || element.kind !== "exit") return;
    setMapDataAndExport((current) => ({
      ...current,
      exits: current.exits.map((exit) =>
        exit.id === element.id ? { ...exit, destinationSpawnId } : exit,
      ),
    }));
  };

  const updateSelectedExitDestinationMap = async (destinationMapId: string) => {
    const element = selectedElement;
    if (!element || element.kind !== "exit") return;

    const worldSpawnOptions = getWorldDestinationSpawnOptions(destinationMapId);
    if (worldSpawnOptions) {
      const destinationSpawnId = worldSpawnOptions[0]?.id ?? "";
      setMapDataAndExport((current) => ({
        ...current,
        exits: current.exits.map((exit) =>
          exit.id === element.id ? { ...exit, destinationMapId, destinationSpawnId } : exit,
        ),
      }));
      return;
    }

    if (!isMapEditorStageMapId(destinationMapId)) return;

    try {
      const destinationMapData = destinationMapDataById[destinationMapId] ?? (await fetchMapData(destinationMapId)).mapData;
      setDestinationMapDataById((current) => ({ ...current, [destinationMapId]: destinationMapData }));
      const destinationSpawnId = destinationMapData.spawnPoints[0]?.id ?? "";
      setMapDataAndExport((current) => ({
        ...current,
        exits: current.exits.map((exit) =>
          exit.id === element.id ? { ...exit, destinationMapId, destinationSpawnId } : exit,
        ),
      }));
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : "Destination map load failed.");
    }
  };

  const updateSelectedEnemyField = (
    field: "detectRadius" | "chaseRadius" | "contactRadius" | "moveSpeedPixelsPerSecond",
    value: number,
  ) => {
    const element = selectedElement;
    if (!element || element.kind !== "enemy") return;
    setMapDataAndExport((current) => ({
      ...current,
      enemies: current.enemies.map((enemy) =>
        enemy.id === element.id ? { ...enemy, [field]: Math.max(1, value) } : enemy,
      ),
    }));
  };

  const updateSelectedSpawnField = (field: "facing" | "id", value: string) => {
    const element = selectedElement;
    if (!element || element.kind !== "spawn") return;
    setMapDataAndExport((current) => ({
      ...current,
      playerSpawn:
        field === "facing" && isPrimarySpawn(current, element.id) && (value === "left" || value === "right")
          ? { ...current.playerSpawn, facing: value }
          : current.playerSpawn,
      spawnPoints: current.spawnPoints.map((spawn) => {
        if (spawn.id !== element.id) return spawn;
        if (field === "id") {
          const id = value.trim();
          if (id.length > 0 && current.spawnPoints.some((candidate) => candidate.id === id && candidate.id !== element.id)) {
            setEntityIdError("このIDは既に使用されています");
            return spawn;
          }
          setEntityIdError(null);
          return id.length > 0 ? { ...spawn, id } : spawn;
        }
        return value === "left" || value === "right" ? { ...spawn, facing: value } : spawn;
      }),
    }));
    if (field === "id" && value.trim().length > 0) {
      setSelectedElement({ kind: "spawn", id: value.trim() });
    }
  };

  const updateSelectedNpcField = (
    field:
      | "battleEncounterId"
      | "dialogueId"
      | "displayScale"
      | "displayName"
      | "foodId"
      | "id"
      | "interactionRadius"
      | "storyEventIds",
    value: string | number | readonly string[],
  ) => {
    const element = selectedElement;
    if (!element || element.kind !== "npc") return;
    setMapDataAndExport((current) => ({
      ...current,
      npcs: current.npcs.map((npc) => {
        if (npc.id !== element.id) return npc;
        if (field === "id") {
          const id = String(value).trim();
          if (id.length > 0 && current.npcs.some((candidate) => candidate.id === id && candidate.id !== element.id)) {
            setEntityIdError("このIDは既に使用されています");
            return npc;
          }
          setEntityIdError(null);
          return id.length > 0 ? { ...npc, id } : npc;
        }
        if (field === "displayName" || field === "dialogueId" || field === "battleEncounterId") {
          const textValue = String(value).trim();
          if (textValue.length === 0) {
            const next = { ...npc };
            delete next[field];
            return next;
          }
          return { ...npc, [field]: textValue };
        }
        if (field === "interactionRadius") {
          return { ...npc, interactionRadius: Math.max(1, Number(value)) };
        }
        if (field === "displayScale") {
          return { ...npc, displayScale: Math.max(0.1, Number(value)) };
        }
        if (field === "storyEventIds") {
          const storyEventIds = Array.isArray(value) ? value : [];
          if (storyEventIds.length === 0) {
            const next = { ...npc };
            delete next.storyEventIds;
            return next;
          }
          return { ...npc, storyEventIds };
        }
        return { ...npc, foodId: value as typeof npc.foodId };
      }),
    }));
    if (field === "id" && typeof value === "string" && value.trim().length > 0) {
      setSelectedElement({ kind: "npc", id: value.trim() });
    }
  };

  const updateSelectedNpcStoryEventIds = (source: string) => {
    const storyEventIds = source
      .split(/[\n,]/)
      .map((eventId) => eventId.trim())
      .filter((eventId) => eventId.length > 0);
    updateSelectedNpcField("storyEventIds", storyEventIds);
  };

  const selectedDetails = (() => {
    if (!selectedElement) return null;
    if (selectedElement.kind === "spawn") return mapData.spawnPoints.find((spawn) => spawn.id === selectedElement.id) ?? null;
    if (selectedElement.kind === "npc") return mapData.npcs.find((npc) => npc.id === selectedElement.id) ?? null;
    if (selectedElement.kind === "exit") return mapData.exits.find((exit) => exit.id === selectedElement.id) ?? null;
    if (selectedElement.kind === "eventPoint") {
      return mapData.eventPoints.find((eventPoint) => eventPoint.id === selectedElement.id) ?? null;
    }
    if (selectedElement.kind === "enemy") return mapData.enemies.find((enemy) => enemy.id === selectedElement.id) ?? null;
    return mapData.safeAreas.find((safeArea) => safeArea.id === selectedElement.id) ?? null;
  })();
  const selectedNpcDetails =
    selectedElement?.kind === "npc" ? mapData.npcs.find((npc) => npc.id === selectedElement.id) ?? null : null;
  const selectedSpawnDetails =
    selectedElement?.kind === "spawn" ? mapData.spawnPoints.find((spawn) => spawn.id === selectedElement.id) ?? null : null;
  const selectedNpcDialogueIds = selectedNpcDetails
    ? Array.from(new Set([
        selectedNpcDetails.dialogueId,
        selectedNpcDetails.preBattleDialogueId,
        selectedNpcDetails.postVictoryDialogueId,
        selectedNpcDetails.postStoryDialogueId,
      ].filter((dialogueId): dialogueId is string => Boolean(dialogueId))))
    : [];
  const getEditableDialogue = (dialogueId: string) => {
    const baseDialogue = SAKURA_STAGE_DIALOGUES.find((dialogue) => dialogue.id === dialogueId);
    const override = mapData.dialogueOverrides?.[dialogueId];
    if (!baseDialogue && !override) return null;
    const overrideLines = override?.lines.map((line) => (typeof line === "string" ? line : line.text));
    return {
      id: dialogueId,
      speakerName: override?.speakerName ?? baseDialogue?.speakerName ?? "",
      lines: overrideLines ?? baseDialogue?.lines ?? [],
    };
  };
  const updateDialogueOverride = (dialogueId: string, field: "speakerName" | "lines", value: string) => {
    const currentDialogue = getEditableDialogue(dialogueId);
    if (!currentDialogue) return;
    setMapDataAndExport((current) => ({
      ...current,
      dialogueOverrides: {
        ...(current.dialogueOverrides ?? {}),
        [dialogueId]: {
          speakerName: field === "speakerName" ? value : currentDialogue.speakerName,
          lines: field === "lines"
            ? value.split("\n").map((text, index) => {
                const currentLine = current.dialogueOverrides?.[dialogueId]?.lines[index];
                if (typeof currentLine !== "object" || currentLine === null) return text;
                return { ...currentLine, text };
              })
            : current.dialogueOverrides?.[dialogueId]?.lines ?? currentDialogue.lines,
        },
      },
    }));
  };
  const selectedExitDestinationSpawnOptions =
    selectedElement?.kind === "exit" && selectedDetails && "destinationMapId" in selectedDetails
      ? getWorldDestinationSpawnOptions(String(selectedDetails.destinationMapId)) ??
        (String(selectedDetails.destinationMapId) === mapData.mapId
          ? mapData
          : destinationMapDataById[String(selectedDetails.destinationMapId)]
        )?.spawnPoints.map((spawn) => ({
          id: spawn.id,
          label: spawn.id,
        })) ??
        []
      : [];

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = parseStage2DMapExportJson(await file.text());
      if (imported.mapId !== selectedMapId) {
        throw new Error(`Import mapId mismatch: expected ${selectedMapId}, got ${imported.mapId}.`);
      }
      replaceMapData(imported, true, loadedMapId === selectedMapId);
      setImportError(null);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Import failed.");
    } finally {
      event.target.value = "";
    }
  };

  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      void loadMapData(selectedMapId);
    }, 0);
    // The editor must hydrate from the canonical JSON API before saving.
    return () => window.clearTimeout(loadTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      if (event.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
      event.preventDefault();
      void saveMapData();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveMapData]);

  const canSave = !loadError && loadedMapId === selectedMapId && mapData.mapId === selectedMapId && loadedRevision !== null;

  return (
    <main className="grid min-h-screen grid-cols-[16rem_1fr_20rem] bg-[#f7e5bd] text-[#3b2414]">
      <aside className="border-r-4 border-[#6b4424] bg-[#fff4d4] p-4">
        <h1 className="text-xl font-black">2D Map Editor</h1>
        <label className="mt-3 block text-xs font-black text-[#7f5a2d]">
          編集するマップ
          <select
            value={selectedMapId}
            onChange={(event) => handleMapSelectionChange(event.target.value)}
            className="mt-2 w-full rounded-lg border-2 border-[#6b4424] bg-white px-2 py-2 text-sm"
          >
            {MAP_EDITOR_MAP_OPTIONS.map((option) => (
              <option key={option.mapId} value={option.mapId}>
                {option.displayName}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-1 text-xs font-bold text-[#7f5a2d]">
          Target: {mapData.mapId}{hasUnsavedChanges ? " / Unsaved" : ""}
        </p>

        <div className="mt-5 space-y-3 rounded-lg border-2 border-[#6b4424] bg-white/65 p-3 text-xs font-bold">
          <h2 className="text-sm font-black">Assets</h2>
          <label className="block">
            Player Scale
            <input
              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
              min={0.1}
              step={0.05}
              type="number"
              value={mapData.playerScale ?? 1}
              onChange={(event) => updatePlayerScale(event.target.value)}
            />
          </label>
          <label className="block">
            Vertical Speed
            <input
              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
              min={0.1}
              step={0.05}
              type="number"
              value={mapData.verticalSpeedMultiplier ?? 0.5}
              onChange={(event) => updateVerticalSpeedMultiplier(event.target.value)}
            />
          </label>
          <label className="block">
            Player Move Speed
            <input
              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
              min={0.1}
              step={0.05}
              type="number"
              value={mapData.playerMoveSpeedMultiplier ?? 1}
              onChange={(event) => updatePlayerMoveSpeedMultiplier(event.target.value)}
            />
          </label>
          <div className="space-y-2 rounded border-2 border-[#d0a263] bg-[#fff9e6] p-2">
            <label className="flex items-center gap-2">
              <input
                checked={mapData.playerPerspective?.enabled ?? true}
                onChange={(event) => updatePlayerPerspectiveField("enabled", event.target.checked)}
                type="checkbox"
              />
              Perspective Enabled
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                Far Y
                <input
                  className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                  type="number"
                  value={mapData.playerPerspective?.farY ?? 0}
                  onChange={(event) => updatePlayerPerspectiveField("farY", event.target.value)}
                />
              </label>
              <label className="block">
                Near Y
                <input
                  className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                  type="number"
                  value={mapData.playerPerspective?.nearY ?? mapData.background.height}
                  onChange={(event) => updatePlayerPerspectiveField("nearY", event.target.value)}
                />
              </label>
              <label className="block">
                Far Scale
                <input
                  className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                  min={0.1}
                  step={0.05}
                  type="number"
                  value={mapData.playerPerspective?.farScale ?? 0.65}
                  onChange={(event) => updatePlayerPerspectiveField("farScale", event.target.value)}
                />
              </label>
              <label className="block">
                Near Scale
                <input
                  className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                  min={0.1}
                  step={0.05}
                  type="number"
                  value={mapData.playerPerspective?.nearScale ?? 1}
                  onChange={(event) => updatePlayerPerspectiveField("nearScale", event.target.value)}
                />
              </label>
            </div>
          </div>
          <label className="block">
            Background src
            <input
              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
              value={mapData.background.src}
              onChange={(event) => updateBackgroundField("src", event.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              BG width
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                type="number"
                value={mapData.background.width}
                onChange={(event) => updateBackgroundField("width", event.target.value)}
              />
            </label>
            <label className="block">
              BG height
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                type="number"
                value={mapData.background.height}
                onChange={(event) => updateBackgroundField("height", event.target.value)}
              />
            </label>
          </div>
          <label className="block">
            WalkMask type
            <select
              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
              value={mapData.walkMask.type}
              onChange={(event) => updateWalkMaskType(event.target.value as EditableStage2DMapDefinition["walkMask"]["type"])}
            >
              <option value="prototype">prototype</option>
              <option value="image">image</option>
            </select>
          </label>
          {mapData.walkMask.type === "image" ? (
            <label className="block">
              WalkMask src
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                value={mapData.walkMask.src}
                onChange={(event) => updateWalkMaskField("src", event.target.value)}
              />
            </label>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              Mask width
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                type="number"
                value={mapData.walkMask.width}
                onChange={(event) => updateWalkMaskField("width", event.target.value)}
              />
            </label>
            <label className="block">
              Mask height
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                type="number"
                value={mapData.walkMask.height}
                onChange={(event) => updateWalkMaskField("height", event.target.value)}
              />
            </label>
          </div>
          <label className="block">
            Foreground src
            <input
              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
              placeholder="/images/.../foreground.png"
              value={mapData.foreground?.src ?? ""}
              onChange={(event) => updateForegroundField("src", event.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              FG width
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                type="number"
                value={mapData.foreground?.width ?? mapData.background.width}
                onChange={(event) => updateForegroundField("width", event.target.value)}
              />
            </label>
            <label className="block">
              FG height
              <input
                className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                type="number"
                value={mapData.foreground?.height ?? mapData.background.height}
                onChange={(event) => updateForegroundField("height", event.target.value)}
              />
            </label>
          </div>
          <button
            type="button"
            onClick={clearForeground}
            className="w-full rounded border-2 border-[#6b4424] bg-[#fff0b9] px-2 py-1 font-black"
          >
            Clear Foreground
          </button>
          {assetWarnings.length > 0 ? (
            <div className="rounded border-2 border-[#b45b25] bg-[#ffe1bd] p-2 text-[#7a2e2a]">
              {assetWarnings.map((warning) => <p key={warning}>{warning}</p>)}
            </div>
          ) : null}
        </div>

        <div className="mt-5 space-y-2">
          {(["select", "spawn", "npc", "exit", "eventPoint", "enemy", "safeArea"] as const).map((tool) => (
            <button
              key={tool}
              type="button"
              onClick={() => setSelectedTool(tool)}
              className={`w-full rounded-lg border-2 px-3 py-2 text-left text-sm font-black ${
                selectedTool === tool
                  ? "border-[#31582f] bg-[#4f8d55] text-[#fff4d4]"
                  : "border-[#6b4424] bg-[#fff0b9]"
              }`}
            >
              {tool}
            </button>
          ))}
        </div>

        <label className="mt-5 block text-xs font-black text-[#7f5a2d]">
          NPC
          <select
            value={selectedNpcFoodId}
            onChange={(event) => setSelectedNpcFoodId(event.target.value as typeof selectedNpcFoodId)}
            className="mt-2 w-full rounded-lg border-2 border-[#6b4424] bg-white px-2 py-2 text-sm"
          >
            {MAP_EDITOR_NPC_OPTIONS.map((option) => (
              <option key={option.foodId} value={option.foodId}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-5 block text-xs font-black text-[#7f5a2d]">
          Enemy
          <select
            value={selectedEnemyOption.encounterId}
            onChange={(event) => {
              const nextOption = MAP_EDITOR_ENEMY_OPTIONS.find((option) => option.encounterId === event.target.value);
              if (nextOption) setSelectedEnemyOption(nextOption);
            }}
            className="mt-2 w-full rounded-lg border-2 border-[#6b4424] bg-white px-2 py-2 text-sm"
          >
            {MAP_EDITOR_ENEMY_OPTIONS.map((option) => (
              <option key={option.encounterId} value={option.encounterId}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-5 flex items-center gap-2 text-sm font-black">
          <input checked={showWalkMask} onChange={(event) => setShowWalkMask(event.target.checked)} type="checkbox" />
          WalkMask表示
        </label>

        <label className="mt-2 flex items-center gap-2 text-sm font-black">
          <input checked={showForeground} onChange={(event) => setShowForeground(event.target.checked)} type="checkbox" />
          Foreground表示
        </label>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={!canSave}
            onClick={() => void saveMapData()}
            className="w-full rounded-lg border-2 border-[#31582f] bg-[#4f8d55] px-3 py-2 text-sm font-black text-[#fff4d4] disabled:cursor-not-allowed disabled:border-[#8a7b67] disabled:bg-[#b7aa94] disabled:text-[#5f5144]"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              const source = createStage2DMapExportJson(mapData);
              setExportJson(source);
              downloadJson(`${mapData.mapId}.2d-map.json`, source);
            }}
            className="w-full rounded-lg border-2 border-[#31582f] bg-[#4f8d55] px-3 py-2 text-sm font-black text-[#fff4d4]"
          >
            Export JSON
          </button>
          <label className="block rounded-lg border-2 border-[#6b4424] bg-[#fff0b9] px-3 py-2 text-center text-sm font-black">
            Import JSON
            <input accept="application/json,.json" className="hidden" onChange={handleImport} type="file" />
          </label>
          <button
            type="button"
            onClick={() => void reloadMapData()}
            className="w-full rounded-lg border-2 border-[#6b4424] bg-[#fff0b9] px-3 py-2 text-sm font-black"
          >
            Reset / Reload
          </button>
          {!canSave ? (
            <p className="text-xs font-black text-[#9d2d24]">
              Save is locked until the selected canonical MapData JSON is loaded.
            </p>
          ) : null}
          {saveMessage ? <p className="text-xs font-black text-[#31582f]">{saveMessage}</p> : null}
          {importError ? <p className="text-xs font-black text-[#9d2d24]">{importError}</p> : null}
        </div>
      </aside>

      <section className="flex min-w-0 flex-col">
        <div className="border-b-4 border-[#6b4424] bg-[#f0c67c] px-4 py-2 text-sm font-black">
          Click: 配置 / Select。Drag: 移動。Exit・EventPoint右下ハンドル: 範囲変更。
        </div>
        <div
          ref={containerRef}
          className="relative min-h-0 flex-1 overflow-hidden bg-[#2f6244]"
          onPointerDown={handleMapPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={clearDragState}
        >
          <div className="absolute" style={renderedMapStyle}>
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${mapData.background.src})` }}
            />
            {showForeground && mapData.foreground?.src ? (
              <div
                className="absolute left-0 top-0 pointer-events-none bg-cover bg-center"
                style={{
                  backgroundImage: `url(${mapData.foreground.src})`,
                  height: mapData.foreground.height * transform.scale,
                  width: mapData.foreground.width * transform.scale,
                }}
              />
            ) : null}
            {showWalkMask && mapData.walkMask.type === "prototype" ? (
              <div className="absolute inset-0 pointer-events-none bg-black/45">
                {mapData.walkMask.walkableRects.map((rect, index) => (
                  <div
                    key={`${rect.x}:${rect.y}:${index}`}
                    className="absolute bg-white/45"
                    style={{
                      height: rect.height * transform.scale,
                      left: rect.x * transform.scale,
                      top: rect.y * transform.scale,
                      width: rect.width * transform.scale,
                    }}
                  />
                ))}
              </div>
            ) : null}
            {showWalkMask && mapData.walkMask.type === "image" ? (
              <div
                className="absolute inset-0 bg-contain bg-center bg-no-repeat opacity-45 mix-blend-screen"
                style={{ backgroundImage: `url(${mapData.walkMask.src})` }}
              />
            ) : null}
            {mapData.playerPerspective?.enabled ?? true ? (
              <>
                <div
                  className="pointer-events-none absolute left-0 right-0 border-t-4 border-dashed border-[#31582f]"
                  style={{ top: (mapData.playerPerspective?.farY ?? 0) * transform.scale }}
                >
                  <span className="absolute left-2 -translate-y-full rounded bg-[#31582f] px-2 py-0.5 text-[10px] font-black text-white">
                    Far Y
                  </span>
                </div>
                <div
                  className="pointer-events-none absolute left-0 right-0 border-t-4 border-dashed border-[#c95042]"
                  style={{ top: (mapData.playerPerspective?.nearY ?? mapData.background.height) * transform.scale }}
                >
                  <span className="absolute left-2 -translate-y-full rounded bg-[#c95042] px-2 py-0.5 text-[10px] font-black text-white">
                    Near Y
                  </span>
                </div>
              </>
            ) : null}

            {mapData.spawnPoints.map((spawn) => {
              const selected = isSameElement(selectedElement, { kind: "spawn", id: spawn.id });
              return (
                <button
                  key={spawn.id}
                  type="button"
                  onPointerDown={(event) => selectAndDrag(event, { kind: "spawn", id: spawn.id }, "move")}
                  className={`absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 ${
                    selected ? "border-white bg-[#31582f]" : "border-[#31582f] bg-[#a6e475]"
                  }`}
                  style={{ left: spawn.position.x * transform.scale, top: spawn.position.y * transform.scale }}
                  title={spawn.id}
                />
              );
            })}

            {mapData.npcs.map((npc) => {
              const selected = isSameElement(selectedElement, { kind: "npc", id: npc.id });
              const npcLabel = npc.displayName ?? npc.foodId;
              return (
                <button
                  key={npc.id}
                  type="button"
                  onPointerDown={(event) => selectAndDrag(event, { kind: "npc", id: npc.id }, "move")}
                  className={`absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 ${
                    selected ? "border-white bg-[#aa3e2d]" : "border-[#6b4424] bg-[#ffd27a]"
                  }`}
                  style={{ left: npc.position.x * transform.scale, top: npc.position.y * transform.scale }}
                  title={`${npc.id}: ${npcLabel}`}
                >
                  {selected ? (
                    <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-[#3b2416] px-2 py-0.5 text-[10px] font-black text-white">
                      {npcLabel}
                    </span>
                  ) : null}
                </button>
              );
            })}

            {mapData.enemies.map((enemy) => {
              const selected = isSameElement(selectedElement, { kind: "enemy", id: enemy.id });
              return (
                <div key={enemy.id} className="absolute" style={{ left: 0, top: 0 }}>
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#c95042]/70 bg-[#c95042]/10"
                    style={{
                      height: enemy.detectRadius * 2 * transform.scale,
                      left: enemy.spawnPosition.x * transform.scale,
                      top: enemy.spawnPosition.y * transform.scale,
                      width: enemy.detectRadius * 2 * transform.scale,
                    }}
                  />
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#7a2e2a]/45"
                    style={{
                      height: enemy.chaseRadius * 2 * transform.scale,
                      left: enemy.spawnPosition.x * transform.scale,
                      top: enemy.spawnPosition.y * transform.scale,
                      width: enemy.chaseRadius * 2 * transform.scale,
                    }}
                  />
                  <button
                    type="button"
                    onPointerDown={(event) => selectAndDrag(event, { kind: "enemy", id: enemy.id }, "move")}
                    className={`absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 ${
                      selected ? "border-white bg-[#7a2e2a]" : "border-[#7a2e2a] bg-[#ff8a72]"
                    }`}
                    style={{ left: enemy.spawnPosition.x * transform.scale, top: enemy.spawnPosition.y * transform.scale }}
                    title={enemy.id}
                  />
                </div>
              );
            })}

            {mapData.exits.map((exit) => {
              const selected = isSameElement(selectedElement, { kind: "exit", id: exit.id });
              return (
                <div
                  key={exit.id}
                  onPointerDown={(event) => selectAndDrag(event, { kind: "exit", id: exit.id }, "move")}
                  className={`absolute border-4 ${selected ? "border-white bg-[#3c82f6]/35" : "border-[#2459b8] bg-[#3c82f6]/25"}`}
                  style={{
                    height: exit.bounds.height * transform.scale,
                    left: exit.bounds.x * transform.scale,
                    top: exit.bounds.y * transform.scale,
                    width: exit.bounds.width * transform.scale,
                  }}
                  title={exit.id}
                >
                  <button
                    type="button"
                    aria-label={`${exit.id} resize`}
                    className="absolute bottom-0 right-0 h-4 w-4 translate-x-1/2 translate-y-1/2 rounded-sm border-2 border-white bg-[#2459b8]"
                    onPointerDown={(event) => selectAndDrag(event, { kind: "exit", id: exit.id }, "resize")}
                  />
                </div>
              );
            })}

            {mapData.eventPoints.map((eventPoint) => {
              const selected = isSameElement(selectedElement, { kind: "eventPoint", id: eventPoint.id });
              return (
                <div
                  key={eventPoint.id}
                  onPointerDown={(event) => selectAndDrag(event, { kind: "eventPoint", id: eventPoint.id }, "move")}
                  className={`absolute border-4 ${selected ? "border-white bg-[#c23dbb]/35" : "border-[#8b2f85] bg-[#c23dbb]/25"}`}
                  style={{
                    height: eventPoint.bounds.height * transform.scale,
                    left: eventPoint.bounds.x * transform.scale,
                    top: eventPoint.bounds.y * transform.scale,
                    width: eventPoint.bounds.width * transform.scale,
                  }}
                  title={eventPoint.id}
                >
                  <button
                    type="button"
                    aria-label={`${eventPoint.id} resize`}
                    className="absolute bottom-0 right-0 h-4 w-4 translate-x-1/2 translate-y-1/2 rounded-sm border-2 border-white bg-[#8b2f85]"
                    onPointerDown={(event) => selectAndDrag(event, { kind: "eventPoint", id: eventPoint.id }, "resize")}
                  />
                </div>
              );
            })}

            {mapData.safeAreas.map((safeArea) => {
              const selected = isSameElement(selectedElement, { kind: "safeArea", id: safeArea.id });
              return (
                <div
                  key={safeArea.id}
                  onPointerDown={(event) => selectAndDrag(event, { kind: "safeArea", id: safeArea.id }, "move")}
                  className={`absolute border-4 ${selected ? "border-white bg-[#4f8d55]/35" : "border-[#31582f] bg-[#4f8d55]/25"}`}
                  style={{
                    height: safeArea.bounds.height * transform.scale,
                    left: safeArea.bounds.x * transform.scale,
                    top: safeArea.bounds.y * transform.scale,
                    width: safeArea.bounds.width * transform.scale,
                  }}
                  title={safeArea.id}
                >
                  <button
                    type="button"
                    aria-label={`${safeArea.id} resize`}
                    className="absolute bottom-0 right-0 h-4 w-4 translate-x-1/2 translate-y-1/2 rounded-sm border-2 border-white bg-[#31582f]"
                    onPointerDown={(event) => selectAndDrag(event, { kind: "safeArea", id: safeArea.id }, "resize")}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <aside className="border-l-4 border-[#6b4424] bg-[#fff4d4] p-4">
        <h2 className="text-lg font-black">選択中</h2>
        {selectedElement && selectedDetails ? (
          <div className="mt-3 space-y-3 text-sm font-bold">
            <p>kind: {selectedElement.kind}</p>
            <p>id: {"id" in selectedDetails ? selectedDetails.id : selectedElement.id}</p>
            {"position" in selectedDetails ? (
              <>
                <p>x: {Math.round(selectedDetails.position.x)}</p>
                <p>y: {Math.round(selectedDetails.position.y)}</p>
              </>
            ) : null}
            {"spawnPosition" in selectedDetails ? (
              <>
                <p>x: {Math.round(selectedDetails.spawnPosition.x)}</p>
                <p>y: {Math.round(selectedDetails.spawnPosition.y)}</p>
                {(["detectRadius", "chaseRadius", "contactRadius", "moveSpeedPixelsPerSecond"] as const).map((field) => (
                  <label key={field} className="block">
                    {field}
                    <input
                      className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                      type="number"
                      value={Math.round(selectedDetails[field])}
                      onChange={(event) => updateSelectedEnemyField(field, Number(event.target.value))}
                    />
                  </label>
                ))}
                <p>encounterId: {selectedDetails.encounterId}</p>
              </>
            ) : null}
            {"bounds" in selectedDetails ? (
              <>
                {(["x", "y", "width", "height"] as const).map((field) => (
                  <label key={field} className="block">
                    {field}
                    <input
                      className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                      type="number"
                      value={Math.round(selectedDetails.bounds[field])}
                      onChange={(event) => updateSelectedRectField(field, Number(event.target.value))}
                    />
                  </label>
                ))}
              </>
            ) : null}
            {selectedSpawnDetails ? (
              <div className="space-y-3 rounded-lg border-2 border-[#6b4424] bg-white/70 p-3">
                <p className="text-xs font-black text-[#7f5a2d]">SpawnPoint</p>
                <label className="block">
                  Spawn ID
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    value={selectedSpawnDetails.id}
                    onChange={(event) => updateSelectedSpawnField("id", event.target.value)}
                  />
                  {entityIdError ? <span className="mt-1 block text-xs font-black text-[#9d2d24]">{entityIdError}</span> : null}
                </label>
                <label className="block">
                  Facing
                  <select
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    value={selectedSpawnDetails.facing}
                    onChange={(event) => updateSelectedSpawnField("facing", event.target.value)}
                  >
                    <option value="left">left</option>
                    <option value="right">right</option>
                  </select>
                </label>
              </div>
            ) : null}
            {selectedNpcDetails ? (
              <div className="space-y-3 rounded-lg border-2 border-[#6b4424] bg-white/70 p-3">
                <p className="text-xs font-black text-[#7f5a2d]">NPC個別設定</p>
                <label className="block">
                  NPC ID
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    value={selectedNpcDetails.id}
                    onChange={(event) => updateSelectedNpcField("id", event.target.value)}
                  />
                  {entityIdError ? <span className="mt-1 block text-xs font-black text-[#9d2d24]">{entityIdError}</span> : null}
                </label>
                <label className="block">
                  表示名
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    placeholder="未設定"
                    value={selectedNpcDetails.displayName ?? ""}
                    onChange={(event) => updateSelectedNpcField("displayName", event.target.value)}
                  />
                </label>
                <label className="block">
                  FoodId / 使用キャラクター
                  <select
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    value={selectedNpcDetails.foodId}
                    onChange={(event) => updateSelectedNpcField("foodId", event.target.value)}
                  >
                    {MAP_EDITOR_NPC_OPTIONS.map((option) => (
                      <option key={option.foodId} value={option.foodId}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  DialogueId
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    placeholder="未設定"
                    value={selectedNpcDetails.dialogueId ?? ""}
                    onChange={(event) => updateSelectedNpcField("dialogueId", event.target.value)}
                  />
                </label>
                <label className="block">
                  StoryEventIds
                  <textarea
                    className="mt-1 h-24 w-full resize-none rounded border-2 border-[#6b4424] px-2 py-1 font-mono text-xs"
                    placeholder="1行に1つ、またはカンマ区切り"
                    value={(selectedNpcDetails.storyEventIds ?? []).join("\n")}
                    onChange={(event) => updateSelectedNpcStoryEventIds(event.target.value)}
                  />
                </label>
                <label className="block">
                  BattleEncounterId
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    placeholder="未設定"
                    value={selectedNpcDetails.battleEncounterId ?? ""}
                    onChange={(event) => updateSelectedNpcField("battleEncounterId", event.target.value)}
                  />
                </label>
                <label className="block">
                  interactionRadius
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    min={1}
                    type="number"
                    value={Math.round(selectedNpcDetails.interactionRadius ?? 96)}
                    onChange={(event) => updateSelectedNpcField("interactionRadius", Number(event.target.value))}
                  />
                </label>
                <label className="block">
                  Display Scale
                  <input
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    min={0.1}
                    step={0.05}
                    type="number"
                    value={selectedNpcDetails.displayScale ?? 1}
                    onChange={(event) => updateSelectedNpcField("displayScale", Number(event.target.value))}
                  />
                </label>
                {selectedNpcDialogueIds.length > 0 ? (
                  <div className="space-y-3 rounded-lg border-2 border-[#d0a263] bg-[#fff9e6] p-3">
                    <p className="text-xs font-black text-[#7f5a2d]">NPC会話本文</p>
                    {selectedNpcDialogueIds.map((dialogueId) => {
                      const dialogue = getEditableDialogue(dialogueId);
                      if (!dialogue) return null;
                      return (
                        <div key={dialogueId} className="space-y-2 border-t border-[#d0a263] pt-2 first:border-t-0 first:pt-0">
                          <p className="break-all font-mono text-[11px] text-[#7f5a2d]">{dialogueId}</p>
                          <label className="block">
                            Speaker
                            <input
                              className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                              value={dialogue.speakerName}
                              onChange={(event) => updateDialogueOverride(dialogueId, "speakerName", event.target.value)}
                            />
                          </label>
                          <label className="block">
                            Lines
                            <textarea
                              className="mt-1 h-28 w-full resize-none rounded border-2 border-[#6b4424] px-2 py-1 text-xs"
                              value={dialogue.lines.join("\n")}
                              onChange={(event) => updateDialogueOverride(dialogueId, "lines", event.target.value)}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
            {"foodId" in selectedDetails && selectedElement.kind !== "npc" ? <p>foodId: {selectedDetails.foodId}</p> : null}
            {"destinationMapId" in selectedDetails && "destinationSpawnId" in selectedDetails ? (
              <div className="space-y-3 rounded-lg border-2 border-[#6b4424] bg-white/70 p-3">
                <label className="block">
                  移動先Map
                  <select
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1"
                    value={String(selectedDetails.destinationMapId)}
                    onChange={(event) => void updateSelectedExitDestinationMap(event.target.value)}
                  >
                    {destinationMapOptions.map((option) => (
                      <option key={option.mapId} value={option.mapId}>
                        {option.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  移動先Spawn
                  <select
                    className="mt-1 w-full rounded border-2 border-[#6b4424] px-2 py-1 disabled:opacity-50"
                    disabled={selectedExitDestinationSpawnOptions.length === 0}
                    value={
                      selectedExitDestinationSpawnOptions.some((option) => option.id === String(selectedDetails.destinationSpawnId))
                        ? String(selectedDetails.destinationSpawnId)
                        : ""
                    }
                    onChange={(event) => updateSelectedExitDestinationSpawn(event.target.value)}
                  >
                    {selectedExitDestinationSpawnOptions.length === 0 ? (
                      <option value="">SpawnPointなし</option>
                    ) : null}
                    {selectedExitDestinationSpawnOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}
            {"eventId" in selectedDetails ? <p>eventId: {String(selectedDetails.eventId)}</p> : null}
            <button
              type="button"
              disabled={selectedElement.kind === "spawn"}
              onClick={deleteSelectedElement}
              className="w-full rounded-lg border-2 border-[#7a2e2a] bg-[#c95042] px-3 py-2 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              Delete
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm font-bold text-[#7f5a2d]">未選択</p>
        )}

        <h2 className="mt-6 text-lg font-black">Export Preview</h2>
        <textarea
          readOnly
          className="mt-2 h-64 w-full resize-none rounded-lg border-2 border-[#6b4424] bg-white p-2 font-mono text-xs"
          value={exportJson}
        />
      </aside>
    </main>
  );
};
