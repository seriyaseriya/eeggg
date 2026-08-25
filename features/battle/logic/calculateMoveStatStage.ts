import type {
  BattleCombatantState,
  BattleStatStage,
  MoveDefinition,
  MoveEffect,
  StatStageTarget,
} from "@/features/battle/types";
import { getMoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

export type CalculateMoveStatStageInput = {
  actor: BattleCombatantState;
  target: BattleCombatantState;
  move: MoveDefinition;
};

export type MoveStatStageResult = {
  actorId: FoodInstanceId;
  targetId: FoodInstanceId;
  moveId: MoveId;
  stat: StatStageTarget;
  previousStage: BattleStatStage;
  nextStage: BattleStatStage;
  stagesApplied: number;
  previousRemainingTurns: number;
  nextRemainingTurns: number;
};

const MIN_STAGE = -2;
const MAX_STAGE = 2;

const isBattleStatStage = (value: number): value is BattleStatStage =>
  Number.isInteger(value) && value >= MIN_STAGE && value <= MAX_STAGE;

const clampBattleStatStage = (value: number): BattleStatStage => {
  const clamped = Math.max(MIN_STAGE, Math.min(MAX_STAGE, value));
  if (!isBattleStatStage(clamped)) {
    throw new RangeError("Calculated stat stage must be an integer between -2 and 2.");
  }
  return clamped;
};

const assertActiveCombatant = (combatant: BattleCombatantState, label: string) => {
  if (String(combatant.instanceId).trim().length === 0) {
    throw new RangeError(`${label}.instanceId must not be empty.`);
  }

  if (!Number.isInteger(combatant.currentHp) || combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1.`);
  }

  if (!Number.isInteger(combatant.maxHp) || combatant.maxHp < combatant.currentHp) {
    throw new RangeError(`${label}.maxHp must be an integer greater than or equal to currentHp.`);
  }

  if (!Number.isInteger(combatant.currentSp) || combatant.currentSp < 0) {
    throw new RangeError(`${label}.currentSp must be a non-negative integer.`);
  }

  if (!Number.isInteger(combatant.maxSp) || combatant.maxSp < combatant.currentSp) {
    throw new RangeError(`${label}.maxSp must be an integer greater than or equal to currentSp.`);
  }

  if (!isBattleStatStage(combatant.statStages.attack.stage)) {
    throw new RangeError(`${label}.statStages.attack.stage must be between -2 and 2.`);
  }

  if (!isBattleStatStage(combatant.statStages.defense.stage)) {
    throw new RangeError(`${label}.statStages.defense.stage must be between -2 and 2.`);
  }

  for (const stat of ["attack", "defense"] as const) {
    const timedStage = combatant.statStages[stat];
    if (!Number.isInteger(timedStage.remainingTurns) || timedStage.remainingTurns < 0) {
      throw new RangeError(`${label}.statStages.${stat}.remainingTurns must be a non-negative integer.`);
    }

    if (timedStage.stage === 0 && timedStage.remainingTurns !== 0) {
      throw new RangeError(`${label}.statStages.${stat}.remainingTurns must be 0 at stage 0.`);
    }

    if (timedStage.stage !== 0 && timedStage.remainingTurns < 1) {
      throw new RangeError(`${label}.statStages.${stat}.remainingTurns must be at least 1 when stage is active.`);
    }
  }

  if (combatant.rest.isResting) {
    throw new RangeError(`${label} must not be resting.`);
  }
};

const getSingleStatStageEffect = (move: MoveDefinition): Extract<MoveEffect, { type: "statStage" }> => {
  const effects = move.effects.filter((effect) => effect.type === "statStage");
  if (effects.length !== 1) {
    throw new RangeError("Stat stage moves must include exactly one statStage effect.");
  }
  return effects[0];
};

const assertMove = (move: MoveDefinition) => {
  if (String(move.id).trim().length === 0) {
    throw new RangeError("MoveDefinition.id must not be empty.");
  }

  const category = getMoveEffectCategory(move);
  if (category !== "buff" && category !== "debuff") {
    throw new RangeError("calculateMoveStatStage only supports buff and debuff moves.");
  }

  if (move.target !== "self" && move.target !== "singleAlly" && move.target !== "singleEnemy") {
    throw new RangeError("calculateMoveStatStage currently supports only self, singleAlly, and singleEnemy moves.");
  }
};

const assertDurationTurns = (durationTurns: number) => {
  if (!Number.isInteger(durationTurns) || durationTurns < 3 || durationTurns > 6) {
    throw new RangeError("Stat stage durationTurns must be an integer between 3 and 6.");
  }
};

export const calculateMoveStatStage = ({
  actor,
  target,
  move,
}: CalculateMoveStatStageInput): MoveStatStageResult => {
  assertActiveCombatant(actor, "actor");
  assertActiveCombatant(target, "target");
  assertMove(move);

  const effect = getSingleStatStageEffect(move);

  const isSetToMax = effect.mode === "setToMax";
  if (isSetToMax && effect.stat !== "attack" && effect.stat !== "defense") {
    throw new RangeError("setToMax stat stage effects support only attack and defense.");
  }

  if ((isSetToMax || effect.stages > 0) && actor.side !== target.side) {
    throw new RangeError("Buff moves must target the actor side.");
  }

  if (!isSetToMax && effect.stages < 0 && actor.side === target.side) {
    throw new RangeError("Debuff moves must target the opposing side.");
  }

  if (move.target === "self" && actor.instanceId !== target.instanceId) {
    throw new RangeError("Self stat stage moves must target the actor.");
  }

  if (move.target === "singleAlly" && actor.side !== target.side) {
    throw new RangeError("singleAlly stat stage moves must target an ally.");
  }

  if (move.target === "singleEnemy" && actor.side === target.side) {
    throw new RangeError("singleEnemy stat stage moves must target an enemy.");
  }

  const previousStage = target.statStages[effect.stat];
  assertDurationTurns(effect.durationTurns);

  const nextStage = isSetToMax ? 2 : clampBattleStatStage(previousStage.stage + effect.stages);
  const nextRemainingTurns = nextStage === 0 ? 0 : effect.durationTurns;

  return {
    actorId: actor.instanceId,
    targetId: target.instanceId,
    moveId: move.id,
    stat: effect.stat,
    previousStage: previousStage.stage,
    nextStage,
    stagesApplied: nextStage - previousStage.stage,
    previousRemainingTurns: previousStage.remainingTurns,
    nextRemainingTurns,
  };
};
