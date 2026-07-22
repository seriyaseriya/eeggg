import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";

export type StageClearDefinition = {
  id: string;
  stageId: string;
  title: string;
  body: string;
  subtitle: string;
  clearedBossName: string;
  returnDestination: WorldDestinationId;
  returnButtonLabel: string;
};

export type StageClearResult = {
  stageId: string;
  stageClearDefinitionId: string;
  bossEncounterId: string;
  bossGateId: string;
  clearedMapId: string;
  returnDestination: WorldDestinationId;
};
