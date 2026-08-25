import type { EditableStage2DMapDefinition } from "@/features/map-editor/logic/mapEditorTypes";
import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";
import { parseStage2DMapDefinition } from "@/features/stage-2d/logic/stage2DMapDataValidation";

export const toEditableStage2DMapDefinition = (
  definition: Stage2DMapDefinition,
): EditableStage2DMapDefinition => ({
  ...definition,
  spawnPoints: [...(definition.spawnPoints ?? [])],
  npcs: [...(definition.npcs ?? [])],
  exits: [...(definition.exits ?? [])],
  eventPoints: [...(definition.eventPoints ?? [])],
  enemies: [...(definition.enemies ?? [])],
  safeAreas: [...(definition.safeAreas ?? [])],
});

export const createStage2DMapExportJson = (definition: EditableStage2DMapDefinition): string =>
  JSON.stringify(definition, null, 2);

export const parseStage2DMapExportJson = (source: string): EditableStage2DMapDefinition => {
  return toEditableStage2DMapDefinition(parseStage2DMapDefinition(JSON.parse(source) as unknown));
};
