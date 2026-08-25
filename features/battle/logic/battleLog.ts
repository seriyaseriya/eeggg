import type {
  BattleLogEntry,
  BattleResultState,
  BattleState,
  BattleStatStage,
  StatStageTarget,
} from "@/features/battle/types";
import type { MoveDamageResult } from "@/features/battle/logic/calculateMoveDamage";
import type { MoveHealResult } from "@/features/battle/logic/calculateMoveHeal";
import type { MoveStatStageResult } from "@/features/battle/logic/calculateMoveStatStage";
import type { MoveSupportResult } from "@/features/battle/logic/calculateMoveSupport";
import type { NormalAttackResult } from "@/features/battle/logic/calculateNormalAttack";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

const assertNonNegativeInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer.`);
  }
};

const assertNumber = (value: number, label: string) => {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
};

export const createAttackStartedBattleLogEntry = (
  actorId: FoodInstanceId,
  targetId: FoodInstanceId,
): BattleLogEntry => ({
  type: "attack-started",
  actorId,
  targetId,
});

export const createMoveUsedBattleLogEntry = ({
  actorId,
  moveId,
  targetIds,
}: {
  actorId: FoodInstanceId;
  moveId: MoveId;
  targetIds: readonly FoodInstanceId[];
}): BattleLogEntry => ({
  type: "move-used",
  actorId,
  moveId,
  targetIds: [...targetIds],
});

export const createDamageBattleLogEntry = (targetId: FoodInstanceId, value: number): BattleLogEntry => {
  assertNonNegativeInteger(value, "damage log value");
  return {
    type: "damage",
    targetId,
    value,
  };
};

export const createHealBattleLogEntry = (targetId: FoodInstanceId, value: number): BattleLogEntry => {
  assertNonNegativeInteger(value, "heal log value");
  return {
    type: "heal",
    targetId,
    value,
  };
};

export const createSpRecoveredBattleLogEntry = (targetId: FoodInstanceId, value: number): BattleLogEntry => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError("SP recovered log value must be a positive integer.");
  }

  return {
    type: "sp-recovered",
    targetId,
    value,
  };
};

export const createBarrierStartedBattleLogEntry = (
  targetId: FoodInstanceId,
  value: number,
): BattleLogEntry => {
  assertNonNegativeInteger(value, "barrier started log value");
  return {
    type: "barrier-started",
    targetId,
    value,
  };
};

export const createBarrierAbsorbedBattleLogEntry = (
  targetId: FoodInstanceId,
  value: number,
): BattleLogEntry => {
  assertNonNegativeInteger(value, "barrier absorbed log value");
  return {
    type: "barrier-absorbed",
    targetId,
    value,
  };
};

export const createHpDrainedBattleLogEntry = ({
  actorId,
  targetId,
  value,
}: {
  actorId: FoodInstanceId;
  targetId: FoodInstanceId;
  value: number;
}): BattleLogEntry => {
  assertNonNegativeInteger(value, "hp drained log value");
  return {
    type: "hp-drained",
    actorId,
    targetId,
    value,
  };
};

export const createRecoilDamageBattleLogEntry = (
  targetId: FoodInstanceId,
  value: number,
): BattleLogEntry => {
  assertNonNegativeInteger(value, "recoil damage log value");
  return {
    type: "recoil-damage",
    targetId,
    value,
  };
};

export const createCleansedBattleLogEntry = (targetId: FoodInstanceId): BattleLogEntry => ({
  type: "cleansed",
  targetId,
});

export const createRegenerationHealBattleLogEntry = (
  targetId: FoodInstanceId,
  value: number,
): BattleLogEntry => {
  assertNonNegativeInteger(value, "regeneration heal log value");
  return {
    type: "regeneration-heal",
    targetId,
    value,
  };
};

export const createRevivedBattleLogEntry = (
  targetId: FoodInstanceId,
  value: number,
): BattleLogEntry => {
  assertNonNegativeInteger(value, "revived log value");
  return {
    type: "revived",
    targetId,
    value,
  };
};

export const createEvasionUpStartedBattleLogEntry = (
  targetId: FoodInstanceId,
  remainingTurns: number,
): BattleLogEntry => {
  if (!Number.isInteger(remainingTurns) || remainingTurns <= 0) {
    throw new RangeError("evasion-up-started remainingTurns must be a positive integer.");
  }

  return {
    type: "evasion-up-started",
    targetId,
    remainingTurns,
  };
};

export const createEvasionUpDurationRefreshedBattleLogEntry = ({
  targetId,
  previousRemainingTurns,
  nextRemainingTurns,
}: {
  targetId: FoodInstanceId;
  previousRemainingTurns: number;
  nextRemainingTurns: number;
}): BattleLogEntry => {
  if (!Number.isInteger(previousRemainingTurns) || previousRemainingTurns <= 0) {
    throw new RangeError("evasion-up-duration-refreshed previousRemainingTurns must be a positive integer.");
  }

  if (!Number.isInteger(nextRemainingTurns) || nextRemainingTurns <= 0) {
    throw new RangeError("evasion-up-duration-refreshed nextRemainingTurns must be a positive integer.");
  }

  if (previousRemainingTurns === nextRemainingTurns) {
    throw new RangeError("evasion-up-duration-refreshed logs require different remaining turns.");
  }

  return {
    type: "evasion-up-duration-refreshed",
    targetId,
    previousRemainingTurns,
    nextRemainingTurns,
  };
};

export const createEvasionUpExpiredBattleLogEntry = (
  targetId: FoodInstanceId,
): BattleLogEntry => ({
  type: "evasion-up-expired",
  targetId,
});

export const createStatStageChangedBattleLogEntry = ({
  targetId,
  stat,
  previousStage,
  nextStage,
  stagesApplied,
}: {
  targetId: FoodInstanceId;
  stat: StatStageTarget;
  previousStage: BattleStatStage;
  nextStage: BattleStatStage;
  stagesApplied: number;
}): BattleLogEntry => {
  assertNumber(stagesApplied, "stat stage log stagesApplied");
  if (previousStage === nextStage) {
    throw new RangeError("stat-stage-changed logs require different previousStage and nextStage.");
  }

  return {
    type: "stat-stage-changed",
    targetId,
    stat,
    previousStage,
    nextStage,
    stagesApplied,
  };
};

export const createStatStageDurationRefreshedBattleLogEntry = ({
  targetId,
  stat,
  stage,
  previousRemainingTurns,
  nextRemainingTurns,
}: {
  targetId: FoodInstanceId;
  stat: StatStageTarget;
  stage: BattleStatStage;
  previousRemainingTurns: number;
  nextRemainingTurns: number;
}): BattleLogEntry => {
  assertNonNegativeInteger(previousRemainingTurns, "stat stage duration log previousRemainingTurns");
  assertNonNegativeInteger(nextRemainingTurns, "stat stage duration log nextRemainingTurns");
  if (previousRemainingTurns === nextRemainingTurns) {
    throw new RangeError("stat-stage-duration-refreshed logs require different remaining turns.");
  }

  return {
    type: "stat-stage-duration-refreshed",
    targetId,
    stat,
    stage,
    previousRemainingTurns,
    nextRemainingTurns,
  };
};

export const createStatStageExpiredBattleLogEntry = ({
  targetId,
  stat,
  previousStage,
}: {
  targetId: FoodInstanceId;
  stat: StatStageTarget;
  previousStage: BattleStatStage;
}): BattleLogEntry => {
  if (stat !== "attack" && stat !== "defense") {
    throw new RangeError("stat-stage-expired stat must be attack or defense.");
  }

  if (previousStage === 0) {
    throw new RangeError("stat-stage-expired logs require a non-zero previousStage.");
  }

  return {
    type: "stat-stage-expired",
    targetId,
    stat,
    previousStage,
  };
};

export const createGuardStartedBattleLogEntry = (actorId: FoodInstanceId): BattleLogEntry => ({
  type: "guard-started",
  actorId,
});

export const createRestStartedBattleLogEntry = (targetId: FoodInstanceId): BattleLogEntry => ({
  type: "rest-started",
  targetId,
});

export const createRestRecoveredBattleLogEntry = (
  targetId: FoodInstanceId,
  recoveredHp: number,
): BattleLogEntry => {
  assertNonNegativeInteger(recoveredHp, "rest recovered log recoveredHp");
  return {
    type: "rest-recovered",
    targetId,
    recoveredHp,
  };
};

const createRestRecoveredBattleLogEntriesForSide = (
  previousCombatants: BattleState["playerCombatants"],
  nextCombatants: BattleState["playerCombatants"],
): BattleLogEntry[] => {
  if (previousCombatants.length !== nextCombatants.length) {
    throw new RangeError("BattleState combatant counts must match when creating rest recovery logs.");
  }

  return previousCombatants.flatMap((previousCombatant, index) => {
    const nextCombatant = nextCombatants[index];
    if (!nextCombatant) {
      throw new RangeError("BattleState combatant order must match when creating rest recovery logs.");
    }

    if (previousCombatant.instanceId !== nextCombatant.instanceId) {
      throw new RangeError("BattleState combatant ids must match when creating rest recovery logs.");
    }

    if (previousCombatant.rest.isResting && !nextCombatant.rest.isResting) {
      if (nextCombatant.currentHp <= 0) {
        throw new RangeError("Recovered combatants must have positive currentHp.");
      }

      return [createRestRecoveredBattleLogEntry(nextCombatant.instanceId, nextCombatant.currentHp)];
    }

    return [];
  });
};

export const createRestRecoveredBattleLogEntries = (
  previousState: BattleState,
  nextState: BattleState,
): BattleLogEntry[] => [
  ...createRestRecoveredBattleLogEntriesForSide(
    previousState.playerCombatants,
    nextState.playerCombatants,
  ),
  ...createRestRecoveredBattleLogEntriesForSide(
    previousState.enemyCombatants,
    nextState.enemyCombatants,
  ),
];

const createExpiredStatStageBattleLogEntriesForSide = (
  previousCombatants: BattleState["playerCombatants"],
  nextCombatants: BattleState["playerCombatants"],
): BattleLogEntry[] => {
  if (previousCombatants.length !== nextCombatants.length) {
    throw new RangeError("BattleState combatant counts must match when creating stat stage expired logs.");
  }

  return previousCombatants.flatMap((previousCombatant, index) => {
    const nextCombatant = nextCombatants[index];
    if (!nextCombatant) {
      throw new RangeError("BattleState combatant order must match when creating stat stage expired logs.");
    }

    if (previousCombatant.instanceId !== nextCombatant.instanceId) {
      throw new RangeError("BattleState combatant ids must match when creating stat stage expired logs.");
    }

    const logs: BattleLogEntry[] = [];
    const statTargets = ["attack", "defense"] as const;
    for (const stat of statTargets) {
      const previousStage = previousCombatant.statStages[stat];
      const nextStage = nextCombatant.statStages[stat];

      if (previousStage.stage !== 0 && nextStage.stage === 0) {
        if (nextStage.remainingTurns !== 0) {
          throw new RangeError("Expired stat stages must have 0 remainingTurns.");
        }

        logs.push(
          createStatStageExpiredBattleLogEntry({
            targetId: nextCombatant.instanceId,
            stat,
            previousStage: previousStage.stage,
          }),
        );
      }
    }

    return logs;
  });
};

export const createExpiredStatStageBattleLogEntries = (
  previousState: BattleState,
  nextState: BattleState,
): BattleLogEntry[] => [
  ...createExpiredStatStageBattleLogEntriesForSide(
    previousState.playerCombatants,
    nextState.playerCombatants,
  ),
  ...createExpiredStatStageBattleLogEntriesForSide(
    previousState.enemyCombatants,
    nextState.enemyCombatants,
  ),
];

const createExpiredEvasionUpBattleLogEntriesForSide = (
  previousCombatants: BattleState["playerCombatants"],
  nextCombatants: BattleState["playerCombatants"],
): BattleLogEntry[] => {
  if (previousCombatants.length !== nextCombatants.length) {
    throw new RangeError("BattleState combatant counts must match when creating evasionUp expired logs.");
  }

  return previousCombatants.flatMap((previousCombatant, index) => {
    const nextCombatant = nextCombatants[index];
    if (!nextCombatant) {
      throw new RangeError("BattleState combatant order must match when creating evasionUp expired logs.");
    }

    if (previousCombatant.instanceId !== nextCombatant.instanceId) {
      throw new RangeError("BattleState combatant ids must match when creating evasionUp expired logs.");
    }

    if (previousCombatant.evasionUp.isActive && !nextCombatant.evasionUp.isActive) {
      if (nextCombatant.evasionUp.remainingTurns !== 0) {
        throw new RangeError("Expired evasionUp effects must have 0 remainingTurns.");
      }

      return [createEvasionUpExpiredBattleLogEntry(nextCombatant.instanceId)];
    }

    return [];
  });
};

export const createExpiredEvasionUpBattleLogEntries = (
  previousState: BattleState,
  nextState: BattleState,
): BattleLogEntry[] => [
  ...createExpiredEvasionUpBattleLogEntriesForSide(
    previousState.playerCombatants,
    nextState.playerCombatants,
  ),
  ...createExpiredEvasionUpBattleLogEntriesForSide(
    previousState.enemyCombatants,
    nextState.enemyCombatants,
  ),
];

const createRegenerationBattleLogEntriesForSide = (
  previousCombatants: BattleState["playerCombatants"],
  nextCombatants: BattleState["playerCombatants"],
): BattleLogEntry[] => {
  if (previousCombatants.length !== nextCombatants.length) {
    throw new RangeError("BattleState combatant counts must match when creating regeneration logs.");
  }

  return previousCombatants.flatMap((previousCombatant, index) => {
    const nextCombatant = nextCombatants[index];
    if (!nextCombatant) {
      throw new RangeError("BattleState combatant order must match when creating regeneration logs.");
    }

    if (previousCombatant.instanceId !== nextCombatant.instanceId) {
      throw new RangeError("BattleState combatant ids must match when creating regeneration logs.");
    }

    const hadRegeneration = (previousCombatant.statuses ?? []).some(
      (status) => status.type === "regeneration",
    );
    const recoveredHp = !previousCombatant.rest.isResting && hadRegeneration
      ? nextCombatant.currentHp - previousCombatant.currentHp
      : 0;
    return recoveredHp > 0
      ? [createRegenerationHealBattleLogEntry(nextCombatant.instanceId, recoveredHp)]
      : [];
  });
};

export const createRegenerationBattleLogEntries = (
  previousState: BattleState,
  nextState: BattleState,
): BattleLogEntry[] => [
  ...createRegenerationBattleLogEntriesForSide(
    previousState.playerCombatants,
    nextState.playerCombatants,
  ),
  ...createRegenerationBattleLogEntriesForSide(
    previousState.enemyCombatants,
    nextState.enemyCombatants,
  ),
];

export const createMissBattleLogEntry = (
  actorId: FoodInstanceId,
  targetId: FoodInstanceId,
): BattleLogEntry => ({
  type: "miss",
  actorId,
  targetId,
});

export const createEvadedBattleLogEntry = (
  actorId: FoodInstanceId,
  targetId: FoodInstanceId,
): BattleLogEntry => ({
  type: "evaded",
  actorId,
  targetId,
});

export const createNoEffectBattleLogEntry = (targetId?: FoodInstanceId): BattleLogEntry =>
  targetId
    ? {
        type: "no-effect",
        targetId,
      }
    : {
        type: "no-effect",
      };

export const createCriticalBattleLogEntry = (targetId: FoodInstanceId): BattleLogEntry => ({
  type: "critical",
  targetId,
});

export const createSuperEffectiveBattleLogEntry = (targetId: FoodInstanceId): BattleLogEntry => ({
  type: "super-effective",
  targetId,
});

export const createNotVeryEffectiveBattleLogEntry = (targetId: FoodInstanceId): BattleLogEntry => ({
  type: "not-very-effective",
  targetId,
});

export const createBattleStartBattleLogEntry = (): BattleLogEntry => ({
  type: "battle-start",
});

export const createTurnStartBattleLogEntry = (turnNumber: number): BattleLogEntry => {
  assertNonNegativeInteger(turnNumber, "turn start log turnNumber");
  return {
    type: "turn-start",
    turnNumber,
  };
};

export const createTurnEndBattleLogEntry = (turnNumber: number): BattleLogEntry => {
  assertNonNegativeInteger(turnNumber, "turn end log turnNumber");
  return {
    type: "turn-end",
    turnNumber,
  };
};

export const createVictoryBattleLogEntry = (): BattleLogEntry => ({
  type: "victory",
});

export const createDefeatBattleLogEntry = (): BattleLogEntry => ({
  type: "defeat",
});

export const createSurrenderedBattleLogEntry = (): BattleLogEntry => ({
  type: "surrendered",
});

export const createBattleResultBattleLogEntries = ({
  previousResult,
  nextResult,
}: {
  previousResult: BattleResultState;
  nextResult: BattleResultState;
}): BattleLogEntry[] => {
  if (previousResult.status !== "ongoing") return [];

  if (nextResult.status === "victory") {
    return [createVictoryBattleLogEntry()];
  }

  if (nextResult.status === "defeat") {
    return [createDefeatBattleLogEntry()];
  }

  return [];
};

export const createNormalAttackBattleLogEntries = (result: NormalAttackResult): BattleLogEntry[] => {
  const logs: BattleLogEntry[] = [
    createAttackStartedBattleLogEntry(result.attackerId, result.defenderId),
  ];

  if (!result.hit) {
    logs.push(createEvadedBattleLogEntry(result.attackerId, result.defenderId));
    return logs;
  }

  logs.push(createDamageBattleLogEntry(result.defenderId, result.previousHp - result.nextHp));

  if (result.becomesResting) {
    logs.push(createRestStartedBattleLogEntry(result.defenderId));
  }

  return logs;
};

export const createMoveDamageBattleLogEntries = (result: MoveDamageResult): BattleLogEntry[] => {
  if (
    result.typeEffectiveness !== 0.5 &&
    result.typeEffectiveness !== 1 &&
    result.typeEffectiveness !== 2
  ) {
    throw new RangeError("MoveDamageResult.typeEffectiveness must be 0.5, 1, or 2.");
  }

  const logs: BattleLogEntry[] = [
    createMoveUsedBattleLogEntry({
      actorId: result.attackerId,
      moveId: result.moveId,
      targetIds: [result.defenderId],
    }),
  ];

  if (!result.hit) {
    logs.push(
      result.evaded
        ? createEvadedBattleLogEntry(result.attackerId, result.defenderId)
        : createMissBattleLogEntry(result.attackerId, result.defenderId),
    );
    return logs;
  }

  if (result.barrierAbsorbedDamage > 0) {
    logs.push(createBarrierAbsorbedBattleLogEntry(result.defenderId, result.barrierAbsorbedDamage));
  }

  if (result.typeEffectiveness === 2) {
    logs.push(createSuperEffectiveBattleLogEntry(result.defenderId));
  }

  if (result.typeEffectiveness === 0.5) {
    logs.push(createNotVeryEffectiveBattleLogEntry(result.defenderId));
  }

  logs.push(createDamageBattleLogEntry(result.defenderId, result.previousHp - result.nextHp));

  if (result.becomesResting) {
    logs.push(createRestStartedBattleLogEntry(result.defenderId));
  }

  return logs;
};

export const createMoveHealBattleLogEntries = (result: MoveHealResult): BattleLogEntry[] => {
  const logs: BattleLogEntry[] = [
    createMoveUsedBattleLogEntry({
      actorId: result.actorId,
      moveId: result.moveId,
      targetIds: [result.targetId],
    }),
  ];

  if (result.actualRecoveredHp === 0) {
    logs.push(createNoEffectBattleLogEntry(result.targetId));
    return logs;
  }

  logs.push(createHealBattleLogEntry(result.targetId, result.actualRecoveredHp));
  return logs;
};

export const createMoveStatStageBattleLogEntries = (
  result: MoveStatStageResult,
): BattleLogEntry[] => {
  const logs: BattleLogEntry[] = [
    createMoveUsedBattleLogEntry({
      actorId: result.actorId,
      moveId: result.moveId,
      targetIds: [result.targetId],
    }),
  ];

  if (
    result.previousStage === result.nextStage &&
    result.previousRemainingTurns === result.nextRemainingTurns
  ) {
    logs.push(createNoEffectBattleLogEntry(result.targetId));
    return logs;
  }

  if (result.previousStage === result.nextStage) {
    logs.push(
      createStatStageDurationRefreshedBattleLogEntry({
        targetId: result.targetId,
        stat: result.stat,
        stage: result.previousStage,
        previousRemainingTurns: result.previousRemainingTurns,
        nextRemainingTurns: result.nextRemainingTurns,
      }),
    );
    return logs;
  }

  logs.push(
    createStatStageChangedBattleLogEntry({
      targetId: result.targetId,
      stat: result.stat,
      previousStage: result.previousStage,
      nextStage: result.nextStage,
      stagesApplied: result.stagesApplied,
    }),
  );
  return logs;
};

export const createMoveSpRecoveryBattleLogEntries = (
  result: MoveSupportResult,
): BattleLogEntry[] => {
  if (result.kind !== "spRecovery") {
    throw new RangeError("createMoveSpRecoveryBattleLogEntries only supports SP recovery results.");
  }

  const logs: BattleLogEntry[] = [
    createMoveUsedBattleLogEntry({
      actorId: result.actorId,
      moveId: result.moveId,
      targetIds: [result.targetId],
    }),
  ];

  if (result.actualRecoveredSp === 0) {
    logs.push(createNoEffectBattleLogEntry(result.targetId));
    return logs;
  }

  logs.push(createSpRecoveredBattleLogEntry(result.targetId, result.actualRecoveredSp));
  return logs;
};

export const createMoveEvasionUpBattleLogEntries = (
  result: MoveSupportResult,
): BattleLogEntry[] => {
  if (result.kind !== "evasionUp") {
    throw new RangeError("createMoveEvasionUpBattleLogEntries only supports evasionUp results.");
  }

  const logs: BattleLogEntry[] = [
    createMoveUsedBattleLogEntry({
      actorId: result.actorId,
      moveId: result.moveId,
      targetIds: [result.targetId],
    }),
  ];

  if (!result.previousIsActive && result.nextIsActive) {
    logs.push(createEvasionUpStartedBattleLogEntry(result.targetId, result.nextRemainingTurns));
    return logs;
  }

  if (result.previousRemainingTurns !== result.nextRemainingTurns) {
    logs.push(
      createEvasionUpDurationRefreshedBattleLogEntry({
        targetId: result.targetId,
        previousRemainingTurns: result.previousRemainingTurns,
        nextRemainingTurns: result.nextRemainingTurns,
      }),
    );
    return logs;
  }

  logs.push(createNoEffectBattleLogEntry(result.targetId));
  return logs;
};

export const copyBattleLogEntry = (entry: BattleLogEntry): BattleLogEntry => {
  switch (entry.type) {
    case "attack-started":
      return createAttackStartedBattleLogEntry(entry.actorId, entry.targetId);
    case "move-used":
      return createMoveUsedBattleLogEntry(entry);
    case "damage":
      return createDamageBattleLogEntry(entry.targetId, entry.value);
    case "heal":
      return createHealBattleLogEntry(entry.targetId, entry.value);
    case "sp-recovered":
      return createSpRecoveredBattleLogEntry(entry.targetId, entry.value);
    case "barrier-started":
      return createBarrierStartedBattleLogEntry(entry.targetId, entry.value);
    case "barrier-absorbed":
      return createBarrierAbsorbedBattleLogEntry(entry.targetId, entry.value);
    case "hp-drained":
      return createHpDrainedBattleLogEntry(entry);
    case "recoil-damage":
      return createRecoilDamageBattleLogEntry(entry.targetId, entry.value);
    case "cleansed":
      return createCleansedBattleLogEntry(entry.targetId);
    case "regeneration-heal":
      return createRegenerationHealBattleLogEntry(entry.targetId, entry.value);
    case "revived":
      return createRevivedBattleLogEntry(entry.targetId, entry.value);
    case "evasion-up-started":
      return createEvasionUpStartedBattleLogEntry(entry.targetId, entry.remainingTurns);
    case "evasion-up-duration-refreshed":
      return createEvasionUpDurationRefreshedBattleLogEntry(entry);
    case "evasion-up-expired":
      return createEvasionUpExpiredBattleLogEntry(entry.targetId);
    case "stat-stage-changed":
      return createStatStageChangedBattleLogEntry(entry);
    case "stat-stage-duration-refreshed":
      return createStatStageDurationRefreshedBattleLogEntry(entry);
    case "stat-stage-expired":
      return createStatStageExpiredBattleLogEntry(entry);
    case "guard-started":
      return createGuardStartedBattleLogEntry(entry.actorId);
    case "rest-started":
      return createRestStartedBattleLogEntry(entry.targetId);
    case "rest-recovered":
      return createRestRecoveredBattleLogEntry(entry.targetId, entry.recoveredHp);
    case "miss":
      return createMissBattleLogEntry(entry.actorId, entry.targetId);
    case "evaded":
      return createEvadedBattleLogEntry(entry.actorId, entry.targetId);
    case "no-effect":
      return createNoEffectBattleLogEntry(entry.targetId);
    case "critical":
      return createCriticalBattleLogEntry(entry.targetId);
    case "super-effective":
      return createSuperEffectiveBattleLogEntry(entry.targetId);
    case "not-very-effective":
      return createNotVeryEffectiveBattleLogEntry(entry.targetId);
    case "battle-start":
      return createBattleStartBattleLogEntry();
    case "turn-start":
      return createTurnStartBattleLogEntry(entry.turnNumber);
    case "turn-end":
      return createTurnEndBattleLogEntry(entry.turnNumber);
    case "victory":
      return createVictoryBattleLogEntry();
    case "defeat":
      return createDefeatBattleLogEntry();
    case "surrendered":
      return createSurrenderedBattleLogEntry();
  }
};

export const appendBattleLog = (
  logs: readonly BattleLogEntry[],
  entry: BattleLogEntry,
): BattleLogEntry[] => [...logs.map(copyBattleLogEntry), copyBattleLogEntry(entry)];

export const appendBattleLogs = (
  logs: readonly BattleLogEntry[],
  entries: readonly BattleLogEntry[],
): BattleLogEntry[] => [...logs.map(copyBattleLogEntry), ...entries.map(copyBattleLogEntry)];

export const applyBattleLogs = (
  state: BattleState,
  logs: readonly BattleLogEntry[],
): BattleState => ({
  ...state,
  logs: logs.map(copyBattleLogEntry),
});

export const applyBattleLogEntries = (
  state: BattleState,
  entries: readonly BattleLogEntry[],
): BattleState => applyBattleLogs(state, appendBattleLogs(state.logs, entries));
