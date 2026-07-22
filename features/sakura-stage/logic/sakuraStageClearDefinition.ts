import type { StageClearDefinition } from "@/features/stage-clear/logic/stageClearDefinition";

export const SAKURA_STAGE_CLEAR_DEFINITION = {
  id: "sakura-stage-clear",
  stageId: "sakura-stage",
  title: "\u30b5\u30af\u30e9\u30b9\u30c6\u30fc\u30b8 \u30af\u30ea\u30a2\uff01",
  body: "\u7279\u4e0a\u63e1\u308a\u5bff\u53f8\u3068\u306e\u6226\u3044\u306b\u52dd\u5229\u3057\u305f\u3002",
  subtitle: "\u30b5\u30af\u30e9\u306e\u753a\u306b\u5e73\u548c\u306a\u6642\u9593\u304c\u623b\u3063\u305f\u3002",
  clearedBossName: "\u7279\u4e0a\u63e1\u308a\u5bff\u53f8",
  returnDestination: "food-town",
  returnButtonLabel: "\u30d5\u30fc\u30c9\u30bf\u30a6\u30f3\u3078\u623b\u308b",
} as const satisfies StageClearDefinition;

export const SAKURA_STAGE_CLEAR_DEFINITIONS = [SAKURA_STAGE_CLEAR_DEFINITION] as const satisfies readonly StageClearDefinition[];

export const getSakuraStageClearDefinitionById = (stageClearDefinitionId: string): StageClearDefinition => {
  const definition = SAKURA_STAGE_CLEAR_DEFINITIONS.find((candidate) => candidate.id === stageClearDefinitionId);
  if (!definition) throw new RangeError(`Sakura StageClearDefinition not found: ${stageClearDefinitionId}.`);
  return definition;
};
