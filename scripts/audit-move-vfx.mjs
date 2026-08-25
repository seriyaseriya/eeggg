import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const commonMoves = JSON.parse(readFileSync(resolve(root, "features/battle/data/generated/commonMoves.json"), "utf8")).moves ?? [];
const uniqueMoves = JSON.parse(readFileSync(resolve(root, "features/battle/data/generated/uniqueMoves.json"), "utf8")).moves ?? [];
const registry = JSON.parse(readFileSync(resolve(root, "features/battle-vfx/data/generated/battleVfxRegistry.json"), "utf8"));
const assignments = JSON.parse(readFileSync(resolve(root, "features/battle-vfx/data/generated/moveVfxAssignments.json"), "utf8"));

const moves = [...commonMoves, ...uniqueMoves];
const movesById = new Map(moves.map((move) => [move.id, move]));
const vfxIds = new Set((registry.definitions ?? []).map((definition) => definition.id));
const triggers = new Set(["moveUsed", "hit", "heal", "buff", "debuff", "barrier", "revive"]);
const anchors = new Set(["target", "user", "screen"]);

const warnings = [];
const bindingDistribution = {
  "0": 0,
  "1": 0,
  "2": 0,
  "3": 0,
  "4+": 0,
};

const collectEffects = (value, output = []) => {
  if (!value || typeof value !== "object") return output;
  if (Array.isArray(value)) {
    for (const item of value) collectEffects(item, output);
    return output;
  }
  if (typeof value.type === "string") output.push(value);
  for (const key of ["effects", "thenEffects", "elseEffects", "choices", "options", "pool", "onHitEffects", "onMissEffects"]) {
    if (value[key] !== undefined) collectEffects(value[key], output);
  }
  return output;
};

const hasPositiveStage = (effect) =>
  (effect.type === "statStage" && typeof effect.stages === "number" && effect.stages > 0) ||
  (effect.type === "evasionModifier" && typeof effect.evasionChance === "number" && effect.evasionChance > 0) ||
  ["barrier", "nextAttackBoost", "nextAccuracyBoost", "copyBuffs", "changeAttribute"].includes(effect.type);

const hasNegativeStage = (effect) =>
  (effect.type === "statStage" && typeof effect.stages === "number" && effect.stages < 0) ||
  (effect.type === "evasionModifier" && typeof effect.evasionChance === "number" && effect.evasionChance < 0) ||
  ["accuracyModifier", "removeBuff"].includes(effect.type);

const mechanicsForMove = (move) => {
  const effects = collectEffects(move.effects ?? []);
  return {
    damage: move.role === "attack" || move.damageMultiplier !== undefined || effects.some((effect) => effect.type === "damage"),
    heal: effects.some((effect) => ["healHp", "healSp", "regeneration", "drain", "hpRecovery", "spRecovery"].includes(effect.type)),
    barrier: effects.some((effect) => effect.type === "barrier"),
    revive: effects.some((effect) => effect.type === "revive"),
    buff: effects.some(hasPositiveStage),
    debuff: effects.some(hasNegativeStage),
  };
};

const representativeCases = {
  weakSingleAttack: undefined,
  strongSingleAttack: undefined,
  allEnemiesAttack: undefined,
  fire: undefined,
  waterOrCold: undefined,
  heal: undefined,
  buff: undefined,
  debuff: undefined,
  barrier: undefined,
  revive: undefined,
  damageHeal: undefined,
  damageDebuff: undefined,
  multipleVfx: undefined,
};

for (const move of moves) {
  const bindings = assignments.assignments?.[move.id] ?? [];
  if (bindings.length === 0) bindingDistribution["0"] += 1;
  else if (bindings.length === 1) bindingDistribution["1"] += 1;
  else if (bindings.length === 2) bindingDistribution["2"] += 1;
  else if (bindings.length === 3) bindingDistribution["3"] += 1;
  else bindingDistribution["4+"] += 1;

  const mechanics = mechanicsForMove(move);
  if (!representativeCases.weakSingleAttack && mechanics.damage && bindings.length > 0 && (move.damageMultiplier ?? 1) < 2 && move.target !== "allEnemies") representativeCases.weakSingleAttack = move.id;
  if (!representativeCases.strongSingleAttack && mechanics.damage && (move.damageMultiplier ?? 0) >= 3 && move.target !== "allEnemies") representativeCases.strongSingleAttack = move.id;
  if (!representativeCases.allEnemiesAttack && mechanics.damage && move.target === "allEnemies") representativeCases.allEnemiesAttack = move.id;
  if (!representativeCases.fire && move.attribute === "heat") representativeCases.fire = move.id;
  if (!representativeCases.waterOrCold && move.attribute === "cold") representativeCases.waterOrCold = move.id;
  if (!representativeCases.heal && mechanics.heal) representativeCases.heal = move.id;
  if (!representativeCases.buff && mechanics.buff) representativeCases.buff = move.id;
  if (!representativeCases.debuff && mechanics.debuff) representativeCases.debuff = move.id;
  if (!representativeCases.barrier && mechanics.barrier) representativeCases.barrier = move.id;
  if (!representativeCases.revive && mechanics.revive) representativeCases.revive = move.id;
  if (!representativeCases.damageHeal && mechanics.damage && mechanics.heal) representativeCases.damageHeal = move.id;
  if (!representativeCases.damageDebuff && mechanics.damage && mechanics.debuff) representativeCases.damageDebuff = move.id;
  if (!representativeCases.multipleVfx && bindings.length > 1) representativeCases.multipleVfx = move.id;

  const exactBindingKeys = new Set();
  const triggerAnchorCounts = new Map();
  for (const binding of bindings) {
    if (!vfxIds.has(binding.visualEffectId)) warnings.push(`${move.id}: unknown visualEffectId ${binding.visualEffectId}`);
    if (!triggers.has(binding.trigger)) warnings.push(`${move.id}: invalid trigger ${binding.trigger}`);
    if (binding.anchor !== undefined && !anchors.has(binding.anchor)) warnings.push(`${move.id}: invalid anchor ${binding.anchor}`);

    const exactKey = `${binding.visualEffectId}:${binding.trigger}:${binding.anchor ?? ""}`;
    if (exactBindingKeys.has(exactKey)) warnings.push(`${move.id}: duplicate binding ${exactKey}`);
    exactBindingKeys.add(exactKey);

    const triggerAnchorKey = `${binding.trigger}:${binding.anchor ?? ""}`;
    triggerAnchorCounts.set(triggerAnchorKey, (triggerAnchorCounts.get(triggerAnchorKey) ?? 0) + 1);

    if (binding.trigger === "hit" && !mechanics.damage) warnings.push(`${move.id}: hit VFX without damage mechanic`);
    if (binding.trigger === "heal" && !mechanics.heal) warnings.push(`${move.id}: heal VFX without heal mechanic`);
    if (binding.trigger === "barrier" && !mechanics.barrier) warnings.push(`${move.id}: barrier VFX without barrier mechanic`);
    if (binding.trigger === "revive" && !mechanics.revive) warnings.push(`${move.id}: revive VFX without revive mechanic`);
    if (binding.trigger === "buff" && !mechanics.buff) warnings.push(`${move.id}: buff VFX without buff mechanic`);
    if (binding.trigger === "debuff" && !mechanics.debuff) warnings.push(`${move.id}: debuff VFX without debuff mechanic`);
  }

  for (const [key, count] of triggerAnchorCounts) {
    if (count >= 3) warnings.push(`${move.id}: ${count} VFX bindings share trigger/anchor ${key}`);
  }
}

for (const moveId of Object.keys(assignments.assignments ?? {})) {
  if (!movesById.has(moveId)) warnings.push(`assignment references unknown move ${moveId}`);
}

const summary = {
  totalMoves: moves.length,
  bindingDistribution,
  warningCount: warnings.length,
  warningSamples: warnings.slice(0, 12),
  representativeCases,
};

console.log("Move VFX audit report");
console.log(JSON.stringify(summary, null, 2));
