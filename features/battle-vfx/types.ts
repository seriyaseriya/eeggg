export type BattleVfxAnchor = "target" | "user" | "screen";
export type BattleVfxCategory =
  | "hit"
  | "slash"
  | "explosion"
  | "fire"
  | "water"
  | "wind"
  | "earth"
  | "heal"
  | "buff"
  | "debuff"
  | "barrier"
  | "magic"
  | "other";

export type BattleVfxDefinition = {
  id: string;
  sourcePack: string;
  label: string;
  frames: string[];
  fps: number;
  loop: boolean;
  defaultAnchor: BattleVfxAnchor;
  category: BattleVfxCategory;
  scale: number;
  offsetX?: number;
  offsetY?: number;
};

export type BattleVfxDefinitionOverride = Partial<
  Pick<BattleVfxDefinition, "fps" | "scale" | "offsetX" | "offsetY" | "defaultAnchor" | "category">
>;

export type BattleVfxDefinitionOverrideMap = Record<string, BattleVfxDefinitionOverride>;

export type BattleVfxRegistry = {
  notice: string;
  sourceRoot: string;
  sourceFolderCount: number;
  registeredCount: number;
  skippedFolderCount: number;
  totalFrameCount: number;
  sourceCounts: Record<string, number>;
  categoryCounts: Record<BattleVfxCategory, number>;
  definitions: BattleVfxDefinition[];
};

export type BattleVfxAnchorPoint = {
  x: number;
  y: number;
};
