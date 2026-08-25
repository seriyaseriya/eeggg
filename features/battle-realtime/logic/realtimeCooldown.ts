export const BASE_NORMAL_ATTACK_COOLDOWN_SECONDS = 1;
export const BASE_MOVE_COOLDOWN_SECONDS = 3;
export const MIN_REALTIME_COOLDOWN_SECONDS = 0.1;

const assertFiniteModifier = (value: number, label: string) => {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
};

export const getEffectiveCooldownSeconds = (
  baseCooldownSeconds: number,
  additiveCooldownModifiers: readonly number[] = [],
) => {
  assertFiniteModifier(baseCooldownSeconds, "baseCooldownSeconds");
  if (baseCooldownSeconds <= 0) {
    throw new RangeError("baseCooldownSeconds must be positive.");
  }

  const modifierTotal = additiveCooldownModifiers.reduce((total, modifier, index) => {
    assertFiniteModifier(modifier, `additiveCooldownModifiers[${index}]`);
    return total + modifier;
  }, 0);

  return Math.max(MIN_REALTIME_COOLDOWN_SECONDS, baseCooldownSeconds + modifierTotal);
};

export const getEffectiveNormalAttackCooldownSeconds = (
  additiveCooldownModifiers: readonly number[] = [],
) => getEffectiveCooldownSeconds(BASE_NORMAL_ATTACK_COOLDOWN_SECONDS, additiveCooldownModifiers);

export const getEffectiveMoveCooldownSeconds = (
  additiveCooldownModifiers: readonly number[] = [],
) => getEffectiveCooldownSeconds(BASE_MOVE_COOLDOWN_SECONDS, additiveCooldownModifiers);
