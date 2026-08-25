import type { FoodId } from "@/features/game/types/ids";
import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export type MapEditorTool = "select" | "spawn" | "npc" | "exit" | "eventPoint" | "enemy" | "safeArea";

export type MapEditorElementRef =
  | { kind: "spawn"; id: string }
  | { kind: "npc"; id: string }
  | { kind: "exit"; id: string }
  | { kind: "eventPoint"; id: string }
  | { kind: "enemy"; id: string }
  | { kind: "safeArea"; id: string };

export type MapEditorDragState = {
  element: MapEditorElementRef;
  mode: "move" | "resize";
  offsetX: number;
  offsetY: number;
};

export type MapEditorNpcOption = {
  foodId: FoodId;
  label: string;
};

export type MapEditorEnemyOption = MapEditorNpcOption & {
  encounterId: string;
};

export type EditableStage2DMapDefinition = Stage2DMapDefinition & {
  spawnPoints: NonNullable<Stage2DMapDefinition["spawnPoints"]>;
  npcs: NonNullable<Stage2DMapDefinition["npcs"]>;
  exits: NonNullable<Stage2DMapDefinition["exits"]>;
  eventPoints: NonNullable<Stage2DMapDefinition["eventPoints"]>;
  enemies: NonNullable<Stage2DMapDefinition["enemies"]>;
  safeAreas: NonNullable<Stage2DMapDefinition["safeAreas"]>;
};
