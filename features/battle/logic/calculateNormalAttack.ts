import type { BattleCombatantState, BattleStatStage, MoveAttribute } from "@/features/battle/types";
import { getTypeEffectiveness } from "@/features/battle/logic/getTypeEffectiveness";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type CalculateNormalAttackInput = {
  attacker: BattleCombatantState;
  defender: BattleCombatantState;
  attackAttribute?: MoveAttribute;
  defenderAttribute?: MoveAttribute;
  /** 0 or greater and less than 1. Used only for normal-attack evasion. */
  hitRoll: number;
  /** 0 or greater and less than 1. Used to choose damage inside the +/- 1/16 range. */
  damageRoll: number;
};

export type NormalAttackResult = {
  attackerId: FoodInstanceId;
  defenderId: FoodInstanceId;
  hit: boolean;
  evaded: boolean;
  damage: number;
  previousHp: number;
  nextHp: number;
  becomesResting: boolean;
};

export const BATTLE_EVASION_CHANCE = 0.5;
const DAMAGE_RANDOM_WIDTH_RATIO = 1 / 16;
const GUARD_DAMAGE_MULTIPLIER = 0.5;
const MINIMUM_HIT_DAMAGE = 1;

export const getBattleStatStageMultiplier = (stage: BattleStatStage) => {
  switch (stage) {
    case -2:
      return 0.5;
    case -1:
      return 0.75;
    case 0:
      return 1;
    case 1:
      return 1.25;
    case 2:
      return 1.5;
    default:
      throw new RangeError("Battle stat stage must be between -2 and 2.");
  }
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
};

const assertCombatantCanAttack = (combatant: BattleCombatantState, label: string) => {
  assertCurrentHp(combatant, label);
  assertPositiveInteger(combatant.attack, `${label}.attack`);
  assertPositiveInteger(combatant.defense, `${label}.defense`);

  if (combatant.rest.isResting) {
    throw new RangeError(`${label} must not be resting.`);
  }
};

export const calculateBattleDamage = (
  attacker: BattleCombatantState,
  defender: BattleCombatantState,
  damageRoll: number,
  damageMultiplier = 1,
  typeEffectiveness = 1,
  options: {
    defenseIgnoreRatio?: number;
    ignorePositiveDefenseStages?: number;
    ignoreAllPositiveDefenseStages?: boolean;
  } = {},
) => {
  assertRoll(damageRoll, "damageRoll");

  if (!Number.isFinite(damageMultiplier) || damageMultiplier <= 0) {
    throw new RangeError("damageMultiplier must be a positive finite number.");
  }

  if (typeEffectiveness !== 0.5 && typeEffectiveness !== 1 && typeEffectiveness !== 2) {
    throw new RangeError("typeEffectiveness must be 0.5, 1, or 2.");
  }

  const defenseIgnoreRatio = options.defenseIgnoreRatio ?? 0;
  if (!Number.isFinite(defenseIgnoreRatio) || defenseIgnoreRatio < 0 || defenseIgnoreRatio > 1) {
    throw new RangeError("defenseIgnoreRatio must be between 0 and 1.");
  }
  const ignorePositiveDefenseStages = options.ignorePositiveDefenseStages ?? 0;
  if (!Number.isInteger(ignorePositiveDefenseStages) || ignorePositiveDefenseStages < 0) {
    throw new RangeError("ignorePositiveDefenseStages must be a non-negative integer.");
  }

  const attack = attacker.attack * getBattleStatStageMultiplier(attacker.statStages.attack.stage);
  const defenderDefenseStage = defender.statStages.defense.stage;
  const effectiveDefenseStage =
    defenderDefenseStage > 0
      ? options.ignoreAllPositiveDefenseStages === true
        ? 0
        : Math.max(0, defenderDefenseStage - ignorePositiveDefenseStages)
      : defenderDefenseStage;
  const defense =
    defender.defense *
    getBattleStatStageMultiplier(effectiveDefenseStage as BattleStatStage) *
    (1 - defenseIgnoreRatio);
  const baseDamage = (attack / 2 - defense / 4) * damageMultiplier * typeEffectiveness;
  const randomWidth = Math.max(0, baseDamage) * DAMAGE_RANDOM_WIDTH_RATIO;
  const randomizedDamage = baseDamage + (damageRoll * 2 - 1) * randomWidth;
  const guardedDamage = defender.guard.isActive ? randomizedDamage * GUARD_DAMAGE_MULTIPLIER : randomizedDamage;

  return Math.max(MINIMUM_HIT_DAMAGE, Math.round(guardedDamage));
};

export const calculateNormalAttack = ({
  attacker,
  defender,
  attackAttribute = "none",
  defenderAttribute = "none",
  hitRoll,
  damageRoll,
}: CalculateNormalAttackInput): NormalAttackResult => {
  assertRoll(hitRoll, "hitRoll");
  assertRoll(damageRoll, "damageRoll");
  assertCombatantCanAttack(attacker, "attacker");
  assertCombatantCanAttack(defender, "defender");

  if (attacker.instanceId === defender.instanceId) {
    throw new RangeError("Normal attack attacker and defender must be different combatants.");
  }

  if (attacker.side === defender.side) {
    throw new RangeError("Normal attack defender must be on the opposing side.");
  }

  const evaded = defender.evasionUp.isActive && hitRoll < BATTLE_EVASION_CHANCE;
  const hit = !evaded;
  const previousHp = defender.currentHp;
  const damage = hit
    ? calculateBattleDamage(
        attacker,
        defender,
        damageRoll,
        1,
        getTypeEffectiveness(attackAttribute, defenderAttribute),
      )
    : 0;
  const nextHp = Math.max(0, previousHp - damage);

  return {
    attackerId: attacker.instanceId,
    defenderId: defender.instanceId,
    hit,
    evaded,
    damage,
    previousHp,
    nextHp,
    becomesResting: hit && nextHp === 0,
  };
};
