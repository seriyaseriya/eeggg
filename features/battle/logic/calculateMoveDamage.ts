import type { BattleCombatantState, MoveDefinition } from "@/features/battle/types";
import { BATTLE_EVASION_CHANCE, calculateBattleDamage } from "@/features/battle/logic/calculateNormalAttack";
import { getTypeEffectiveness, type TypeEffectiveness } from "@/features/battle/logic/getTypeEffectiveness";
import { getMoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import {
  applyDamageMitigation,
  getAccuracyDelta,
  getEvasionChanceDelta,
  getNextAccuracyOverride,
  getNextAttackBoostMultiplier,
} from "@/features/battle/logic/battleStatuses";
import { getSingleNormalizedMoveEffect } from "@/features/battle/logic/moveEffects";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

type SingleEnemyDamageMoveDefinition = MoveDefinition & {
  role: "attack";
  target: "singleEnemy";
};

export type CalculateMoveDamageInput = {
  attacker: BattleCombatantState;
  defender: BattleCombatantState;
  move: MoveDefinition;
  typeEffectiveness?: TypeEffectiveness;
  hitRoll: number;
  damageRoll: number;
};

export type MoveDamageResult = {
  attackerId: FoodInstanceId;
  defenderId: FoodInstanceId;
  moveId: MoveId;
  typeEffectiveness: TypeEffectiveness;
  hit: boolean;
  evaded: boolean;
  damage: number;
  rawDamage: number;
  barrierAbsorbedDamage: number;
  damageReductionAmount: number;
  previousHp: number;
  nextHp: number;
  becomesResting: boolean;
  nextAttackerStatuses?: BattleCombatantState["statuses"];
  nextDefenderStatuses?: BattleCombatantState["statuses"];
};

const assertRoll = (value: number, label: string) => {
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(`${label} must be 0 or greater and less than 1.`);
  }
};

const assertPositiveInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${label} must be a positive integer.`);
  }
};

const assertNonNegativeInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer.`);
  }
};

const assertCurrentHp = (combatant: BattleCombatantState, label: string) => {
  assertPositiveInteger(combatant.maxHp, `${label}.maxHp`);
  assertNonNegativeInteger(combatant.currentHp, `${label}.currentHp`);

  if (combatant.currentHp > combatant.maxHp) {
    throw new RangeError(`${label}.currentHp must not exceed maxHp.`);
  }

  if (combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1.`);
  }
};

const assertCombatantCanUseDamageMove = (combatant: BattleCombatantState, label: string) => {
  assertCurrentHp(combatant, label);
  assertPositiveInteger(combatant.attack, `${label}.attack`);
  assertPositiveInteger(combatant.defense, `${label}.defense`);

  if (combatant.rest.isResting) {
    throw new RangeError(`${label} must not be resting.`);
  }
};

function assertDamageMove(move: MoveDefinition): asserts move is SingleEnemyDamageMoveDefinition {
  if (String(move.id).trim().length === 0) {
    throw new RangeError("MoveDefinition.id must not be empty.");
  }

  if (getMoveEffectCategory(move) !== "damage") {
    throw new RangeError("calculateMoveDamage only supports damage moves.");
  }

  if (move.role !== "attack") {
    throw new RangeError("Damage moves must use attack role.");
  }

  if (move.target !== "singleEnemy") {
    throw new RangeError("calculateMoveDamage currently supports only singleEnemy moves.");
  }

  const damageEffect = getSingleNormalizedMoveEffect(move, "damage");
  if (!Number.isFinite(damageEffect.multiplier) || damageEffect.multiplier <= 0) {
    throw new RangeError("Damage MoveEffect.multiplier must be a positive finite number.");
  }

  if (!Number.isFinite(move.accuracy) || move.accuracy < 0 || move.accuracy > 100) {
    throw new RangeError("MoveDefinition.accuracy must be between 0 and 100.");
  }

  getTypeEffectiveness(move.attribute, "none");
}

export const calculateMoveDamage = ({
  attacker,
  defender,
  move,
  typeEffectiveness = 1,
  hitRoll,
  damageRoll,
}: CalculateMoveDamageInput): MoveDamageResult => {
  assertRoll(hitRoll, "hitRoll");
  assertRoll(damageRoll, "damageRoll");
  assertCombatantCanUseDamageMove(attacker, "attacker");
  assertCombatantCanUseDamageMove(defender, "defender");
  assertDamageMove(move);

  if (attacker.instanceId === defender.instanceId) {
    throw new RangeError("Move damage attacker and defender must be different combatants.");
  }

  if (attacker.side === defender.side) {
    throw new RangeError("Move damage defender must be on the opposing side.");
  }

  const effectiveAccuracy = Math.max(
    0,
    Math.min(100, getNextAccuracyOverride(attacker) ?? (move.accuracy + getAccuracyDelta(attacker))),
  );
  const accuracyHit = move.guaranteedHit === true || hitRoll < effectiveAccuracy / 100;
  const effectiveEvasionChance = Math.max(
    0,
    Math.min(100, (defender.evasionUp.isActive ? BATTLE_EVASION_CHANCE * 100 : 0) + getEvasionChanceDelta(defender)),
  ) / 100;
  const evaded = move.guaranteedHit === true
    ? false
    : accuracyHit && effectiveEvasionChance > 0 && hitRoll < (effectiveAccuracy / 100) * effectiveEvasionChance;
  const hit = accuracyHit && !evaded;
  const previousHp = defender.currentHp;
  const damageEffect = getSingleNormalizedMoveEffect(move, "damage");
  const rawDamage = hit
    ? calculateBattleDamage(
        attacker,
        defender,
        damageRoll,
        damageEffect.multiplier * getNextAttackBoostMultiplier(attacker),
        typeEffectiveness,
        {
          defenseIgnoreRatio: damageEffect.defenseIgnoreRatio,
          ignorePositiveDefenseStages: damageEffect.ignorePositiveDefenseStages,
          ignoreAllPositiveDefenseStages: damageEffect.ignoreAllPositiveDefenseStages,
        },
      )
    : 0;
  const mitigation = hit
    ? applyDamageMitigation(defender, rawDamage)
    : {
        hpDamage: 0,
        barrierAbsorbedDamage: 0,
        damageReductionAmount: 0,
        nextStatuses: defender.statuses,
      };
  const damage = mitigation.hpDamage;
  const nextHp = Math.max(0, previousHp - damage);

  return {
    attackerId: attacker.instanceId,
    defenderId: defender.instanceId,
    moveId: move.id,
    typeEffectiveness,
    hit,
    evaded,
    damage,
    rawDamage,
    barrierAbsorbedDamage: mitigation.barrierAbsorbedDamage,
    damageReductionAmount: mitigation.damageReductionAmount,
    previousHp,
    nextHp,
    becomesResting: hit && nextHp === 0,
    nextDefenderStatuses: mitigation.nextStatuses,
  };
};
