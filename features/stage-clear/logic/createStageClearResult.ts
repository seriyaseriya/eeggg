import type { BattleCompletionResult } from "@/features/battle/components/BattleContainer";
import type { BattleDefinition } from "@/features/battle/logic/battleSession";
import type { StageClearDefinition, StageClearResult } from "@/features/stage-clear/logic/stageClearDefinition";

export const createStageClearResult = ({
  battleCompletionResult,
  battleDefinition,
  stageClearDefinition,
}: {
  battleCompletionResult: BattleCompletionResult;
  battleDefinition: BattleDefinition;
  stageClearDefinition: StageClearDefinition;
}): StageClearResult | null => {
  if (battleCompletionResult.outcome !== "victory") return null;

  const { returnContext } = battleDefinition;
  if (returnContext.returnScene !== "stage") return null;
  if (returnContext.battleSource !== "boss-gate") return null;
  if (!returnContext.stageClearDefinitionId) return null;
  if (returnContext.stageClearDefinitionId !== stageClearDefinition.id) return null;
  if (returnContext.stageId !== stageClearDefinition.stageId) {
    throw new RangeError(`StageClearDefinition stage mismatch: ${stageClearDefinition.id}.`);
  }

  return {
    stageId: returnContext.stageId,
    stageClearDefinitionId: stageClearDefinition.id,
    bossEncounterId: battleDefinition.encounterId,
    bossGateId: returnContext.bossGateId ?? returnContext.enemySymbolId,
    clearedMapId: returnContext.mapId,
    returnDestination: stageClearDefinition.returnDestination,
  };
};
