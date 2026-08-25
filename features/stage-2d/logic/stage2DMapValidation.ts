import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export const getStage2DMapAssetWarnings = (definition: Stage2DMapDefinition): string[] => {
  const warnings: string[] = [];
  if (definition.walkMask.width !== definition.background.width || definition.walkMask.height !== definition.background.height) {
    warnings.push("WalkMask size does not match Background size.");
  }
  if (
    definition.foreground &&
    (definition.foreground.width !== definition.background.width ||
      definition.foreground.height !== definition.background.height)
  ) {
    warnings.push("Foreground size does not match Background size.");
  }
  return warnings;
};
